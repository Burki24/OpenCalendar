<?php

declare(strict_types=1);

namespace IPSKalender;

use DateTimeImmutable;
use DateTimeZone;
use InvalidArgumentException;
use Throwable;

require_once __DIR__ . '/CalendarHttpClient.php';
require_once __DIR__ . '/GoogleCalendarProvider.php';

/**
 * Retrieves Google Calendar changes using sync tokens while keeping the existing
 * GoogleCalendarProvider responsible for normalizing complete event objects.
 */
final class GoogleCalendarIncrementalSync
{
    private const API_URL = 'https://www.googleapis.com/calendar/v3';
    private const MAX_PAGES = 100;
    private const MAX_CHANGES = 100_000;
    private bool $retried = false;

    /**
     * Creates an incremental Google Calendar synchronizer.
     */
    public function __construct(
        private readonly GoogleCalendarProvider $provider,
        private readonly CalendarHttpClientInterface $httpClient,
        private readonly string $accessToken
    ) {
        if (trim($accessToken) === '') {
            throw new GoogleCalendarProviderException('Google Calendar is not connected yet.', 401);
        }
    }

    /**
     * Synchronizes one bounded event collection.
     *
     * @return array{items:list<array<string, mixed>>,syncToken:string,incremental:bool}
     */
    public function synchronize(
        string $calendarReference,
        DateTimeImmutable $start,
        DateTimeImmutable $end,
        string $syncToken = ''
    ): array {
        if ($end <= $start) {
            throw new InvalidArgumentException('The event query end must be later than the start.');
        }

        $this->retried = false;
        $syncToken = trim($syncToken);
        if ($syncToken !== '') {
            try {
                return $this->readPages($calendarReference, ['syncToken' => $syncToken]);
            } catch (GoogleCalendarProviderException $exception) {
                if ($exception->httpStatus !== 410) {
                    throw $exception;
                }
            }
        }

        // Google returns the snapshot and its cursor together on the same list traversal.
        return $this->readPages($calendarReference, [
            'timeMin' => $start->setTimezone(new DateTimeZone('UTC'))->format('Y-m-d\TH:i:s\Z'),
            'timeMax' => $end->setTimezone(new DateTimeZone('UTC'))->format('Y-m-d\TH:i:s\Z')
        ]);
    }

    /**
     * @param array<string, string> $parameters
     * @return array{items:list<array<string, mixed>>,syncToken:string,incremental:bool}
     */
    private function readPages(string $calendarReference, array $parameters): array
    {
        $incremental = isset($parameters['syncToken']);
        $calendarId = $this->calendarId($calendarReference);
        $changes = [];
        $pageToken = '';
        $pageCount = 0;
        $seenPageTokens = [];
        $seenEventIds = [];
        $nextSyncToken = '';

        do {
            ++$pageCount;
            $query = [
                'maxResults'   => '2500',
                'singleEvents' => 'true'
            ] + $parameters;
            if ($pageToken !== '') {
                $query['pageToken'] = $pageToken;
            }

            $path = '/calendars/' . rawurlencode($calendarId) . '/events?' . http_build_query($query);
            $data = $this->readWithRetry(fn (): array => $this->requestJson($path));
            if (!is_array($data['items'] ?? null) || !array_is_list($data['items'])) {
                throw new GoogleCalendarProviderException('Google Calendar returned invalid data.');
            }
            foreach ($data['items'] as $item) {
                $eventId = is_string($item['id'] ?? null) ? trim($item['id']) : '';
                if ($eventId === '') {
                    throw new GoogleCalendarProviderException('Google Calendar returned invalid data.');
                }
                if (isset($seenEventIds[$eventId])) {
                    continue;
                }
                $seenEventIds[$eventId] = true;

                if (strtolower(trim((string) ($item['status'] ?? ''))) === 'cancelled') {
                    if (!$incremental) {
                        continue;
                    }
                    $changes[] = $this->deletionMarker($item);
                } else {
                    $changes[] = $this->resolveChange(
                        $calendarReference,
                        $calendarId,
                        $item,
                        (string) ($data['timeZone'] ?? ''),
                        $incremental
                    );
                }

                if (count($changes) > self::MAX_CHANGES) {
                    throw new GoogleCalendarProviderException('Google Calendar returned too many event changes.');
                }
            }

            $pageToken = $this->validatedNextPageToken($data, $seenPageTokens, $pageCount);
            if ($pageToken === '') {
                $nextSyncToken = trim((string) ($data['nextSyncToken'] ?? ''));
            }
        } while ($pageToken !== '');

        if ($nextSyncToken === '') {
            throw new GoogleCalendarProviderException('Google Calendar did not return a synchronization token.');
        }

        if (!$incremental) {
            usort(
                $changes,
                static fn (array $left, array $right): int => ($left['startTimestamp'] <=> $right['startTimestamp'])
                    ?: strcasecmp($left['summary'], $right['summary'])
            );
        }

        return [
            'items'       => $changes,
            'syncToken'   => $nextSyncToken,
            'incremental' => $incremental
        ];
    }

    /**
     * @param array<string, mixed> $item
     * @return array<string, mixed>
     */
    private function resolveChange(
        string $calendarReference,
        string $calendarId,
        array $item,
        string $timezone,
        bool $incremental
    ): array {
        $event = $this->provider->mapListedEvent($calendarId, $item, $timezone);
        if ($event !== null) {
            return $event;
        }
        try {
            return $this->readWithRetry(
                fn (): array => $this->provider->getEventForEdit($calendarReference, trim($item['id']))
            );
        } catch (GoogleCalendarProviderException $exception) {
            if (!$incremental || $exception->httpStatus !== 404) {
                throw $exception;
            }
            return $this->deletionMarker($item);
        }
    }

    /** @return array<string, mixed> */
    private function readWithRetry(callable $read): array
    {
        try {
            return $read();
        } catch (GoogleCalendarProviderException $exception) {
            // Share one retry across all pages. Defer longer or date-based delays to the scheduler.
            if ($this->retried || !$exception->isRateLimit()
                || !in_array($exception->retryAfter, ['', '0', '1'], true)) {
                throw $exception;
            }
            $this->retried = true;
            sleep(1);
            usleep(random_int(0, 500_000));
            return $read();
        }
    }

    /**
     * @param array<string, mixed> $item
     * @return array{_syncDeleted:bool,eventReference:string,seriesId:string}
     */
    private function deletionMarker(array $item): array
    {
        return [
            '_syncDeleted'   => true,
            'eventReference' => trim((string) ($item['id'] ?? '')),
            'seriesId'       => trim((string) ($item['recurringEventId'] ?? ''))
        ];
    }

    /**
     * @param array<string, mixed> $data
     * @param array<string, true>  $seenPageTokens
     */
    private function validatedNextPageToken(array $data, array &$seenPageTokens, int $pageCount): string
    {
        $pageToken = trim((string) ($data['nextPageToken'] ?? ''));
        if ($pageToken === '') {
            return '';
        }
        if ($pageCount >= self::MAX_PAGES) {
            throw new GoogleCalendarProviderException('Google Calendar pagination exceeded the safe page limit.');
        }
        if (isset($seenPageTokens[$pageToken])) {
            throw new GoogleCalendarProviderException('Google Calendar returned a repeated page token.');
        }

        $seenPageTokens[$pageToken] = true;
        return $pageToken;
    }

    /** @return array<string, mixed> */
    private function requestJson(string $path): array
    {
        $response = $this->httpClient->request(
            'GET',
            self::API_URL . $path,
            [
                'Accept'        => 'application/json',
                'Authorization' => 'Bearer ' . $this->accessToken
            ]
        );
        if ($response->statusCode !== 200) {
            throw GoogleCalendarProviderException::fromResponse($response);
        }

        try {
            $data = json_decode($response->body, true, 512, JSON_THROW_ON_ERROR);
        } catch (Throwable) {
            throw new GoogleCalendarProviderException(
                'Google Calendar returned invalid JSON.',
                $response->statusCode
            );
        }
        if (!is_array($data)) {
            throw new GoogleCalendarProviderException('Google Calendar returned invalid data.', $response->statusCode);
        }

        return $data;
    }

    private function calendarId(string $reference): string
    {
        $reference = trim($reference);
        if ($reference === '') {
            throw new GoogleCalendarProviderException('The Google calendar ID is missing.');
        }
        $path = (string) (parse_url($reference, PHP_URL_PATH) ?? '');
        if (preg_match('~/calendars/([^/]+)$~', $path, $matches) === 1) {
            return rawurldecode($matches[1]);
        }

        return $reference;
    }
}
