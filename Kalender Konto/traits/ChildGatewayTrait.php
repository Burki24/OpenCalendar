<?php

declare(strict_types=1);

use IPSKalender\CalDAVIncrementalSync;
use IPSKalender\CalDAVOriginPolicy;
use IPSKalender\CalDAVProvider;
use IPSKalender\CalendarEventLookupProviderInterface;
use IPSKalender\CalendarEventRecurrence;
use IPSKalender\CalendarHttpClient;
use IPSKalender\CalendarProviderError;
use IPSKalender\CalendarProviderInterface;
use IPSKalender\GoogleCalendarIncrementalSync;
use IPSKalender\GoogleCalendarOriginPolicy;
use IPSKalender\GoogleCalendarProvider;
use IPSKalender\GoogleCalendarProviderException;
use IPSKalender\ICalendarAttachmentMetadata;
use IPSKalender\ICalendarRecurrence;
use IPSKalender\ICalendarSubscriptionProvider;
use IPSKalender\MicrosoftCalendarDebugHttpClient;
use IPSKalender\MicrosoftCalendarIncrementalSync;
use IPSKalender\MicrosoftCalendarProvider;
use IPSKalender\MicrosoftGraphOriginPolicy;
use IPSKalender\MicrosoftTodoProvider;
use IPSKalender\RecurringCalendarProviderInterface;

require_once __DIR__ . '/../../libs/CalDAVIncrementalSync.php';
require_once __DIR__ . '/../../libs/GoogleCalendarIncrementalSync.php';
require_once __DIR__ . '/../../libs/MicrosoftCalendarDebugHttpClient.php';
require_once __DIR__ . '/../../libs/MicrosoftCalendarIncrementalSync.php';
require_once __DIR__ . '/../../libs/CalendarProviderError.php';
require_once __DIR__ . '/../../libs/ICalendarSubscriptionProvider.php';
require_once __DIR__ . '/../../libs/ICalendarAttachmentMetadata.php';
require_once __DIR__ . '/../../libs/MicrosoftGraphOriginPolicy.php';
require_once __DIR__ . '/../../libs/MicrosoftTodoProvider.php';

trait KalenderKontoChildGatewayTrait
{
    /**
     * Processes a request received from a child calendar or configurator instance.
     *
     * @param string $JSONString JSON-encoded gateway request.
     * @return string JSON-encoded gateway response.
     */
    public function ForwardData(string $JSONString): string
    {
        $startedAt = microtime(true);

        try {
            $request = $this->DecodeDataFlowMessage($JSONString, self::DATA_ID_FROM_CHILD);

            $operation = (string) ($request['Operation'] ?? '');
            $requestID = (string) ($request['RequestID'] ?? '');
            $debugRequest = !in_array($operation, ['ReadEventsTransferPage', 'ListProviderAttachments', 'DownloadProviderAttachment', 'UploadProviderAttachment', 'DeleteProviderAttachment'], true);
            if ($debugRequest) {
                $this->SendSafeDebug('ChildRequest', [
                    'operation'         => $operation,
                    'provider'          => $this->getProviderName($this->ReadPropertyInteger('Provider')),
                    'calendarSpecified' => trim((string) ($request['CalendarID'] ?? '')) !== '',
                    'requestFields'     => array_values(array_keys($request))
                ]);
            }

            $payload = match ($operation) {
                'ListProviderAttachments'    => $this->listProviderAttachmentsForChild($request),
                'DownloadProviderAttachment' => $this->downloadProviderAttachmentForChild($request),
                'UploadProviderAttachment'   => $this->uploadProviderAttachmentForChild($request),
                'DeleteProviderAttachment'   => $this->deleteProviderAttachmentForChild($request),
                'GetCalendars'               => json_decode($this->GetCalendars(), true, 512, JSON_THROW_ON_ERROR),
                'GetTaskLists'               => json_decode($this->GetTaskLists(), true, 512, JSON_THROW_ON_ERROR),
                'DiscoverCalendars'          => $this->discoverCalendars(),
                'GetEvents'                  => $this->getEventsForChild($request),
                'BeginEventsTransfer'        => $this->beginEventsTransferForChild($request),
                'ReadEventsTransferPage'     => $this->readEventsTransferPageForChild($request),
                'FinishEventsTransfer'       => [
                    'success' => $this->finishEventsTransferForChild($request)
                ],
                'GetEventForEdit'        => $this->getEventForEditForChild($request),
                'GetEventAfterWrite'     => $this->getEventAfterWriteForChild($request),
                'CheckRecurringSeries'   => $this->checkRecurringSeriesForChild($request),
                'CheckPendingTask'       => $this->checkPendingTaskForChild($request),
                'CheckLinkedBufferEvent' => $this->checkPendingTaskForChild($request),
                'GetRecurringSeries'     => $this->getRecurringSeriesForChild($request),
                'GetRecurringFollowing'  => $this->getRecurringFollowingForChild($request),
                'CreateEvent'            => $this->createEventForChild($request),
                'UpdateEvent'            => $this->updateEventForChild($request),
                'DeleteEvent'            => ['success' => $this->deleteEventForChild($request)],
                'SynchronizeTasks'       => $this->synchronizeTasksForChild($request),
                'CreateTask'             => $this->createTaskForChild($request),
                'UpdateTask'             => $this->updateTaskForChild($request),
                'DeleteTask'             => ['success' => $this->deleteTaskForChild($request)],
                'Synchronize'            => ['success' => $this->Synchronize()],
                'TestConnection'         => json_decode($this->TestConnection(), true, 512, JSON_THROW_ON_ERROR),
                default                  => throw new InvalidArgumentException('Unsupported operation: ' . $operation)
            };

            if ($debugRequest) {
                $this->SendSafeDebug('ChildRequestCompleted', [
                    'operation'  => $operation,
                    'durationMs' => (int) round((microtime(true) - $startedAt) * 1000)
                ]);
            }

            return $this->encodeResponse(true, $operation, $requestID, $payload);
        } catch (Throwable $exception) {
            if (in_array(($operation ?? ''), ['ListProviderAttachments', 'DownloadProviderAttachment', 'UploadProviderAttachment', 'DeleteProviderAttachment'], true)) {
                // Provider failures may contain private filenames or URLs. Do not log them.
                return $this->encodeResponse(false, $operation, $requestID ?? '', null, 'Provider attachments are unavailable.');
            }
            $providerError = CalendarProviderError::fromThrowable($exception);
            $this->SendSafeDebug('ChildRequestError', [
                'operation'  => isset($operation) ? $operation : '',
                'type'       => $exception::class,
                'errorType'  => $providerError['type'],
                'httpStatus' => $providerError['httpStatus'],
                'message'    => $this->sanitizeError($exception->getMessage()),
                'code'       => $exception->getCode()
            ]);

            return $this->encodeResponse(
                false,
                isset($operation) ? $operation : '',
                isset($requestID) ? $requestID : '',
                ($operation ?? '') === 'BeginEventsTransfer'
                    && $exception instanceof GoogleCalendarProviderException && $exception->isRateLimit()
                    ? ['GoogleSyncRetryAllowed' => $exception->canRetrySoon()]
                    : null,
                $this->translateErrorMessage($providerError['message']),
                $providerError['type']
            );
        }
    }

    /**
     * @param array<string, mixed> $request
     * @return list<array<string, mixed>>
     */
    private function getEventsForChild(array $request): array
    {
        $calendar = $this->resolveCalendar((string) ($request['CalendarID'] ?? ''));
        $startTimestamp = (int) ($request['Start'] ?? 0);
        $endTimestamp = (int) ($request['End'] ?? 0);
        if ($startTimestamp <= 0 || $endTimestamp <= $startTimestamp) {
            throw new InvalidArgumentException('The requested event time range is invalid.');
        }
        if (($endTimestamp - $startTimestamp) > 6 * 366 * 86400) {
            throw new InvalidArgumentException('The requested event time range is too large.');
        }

        $startedAt = microtime(true);
        $providerType = $this->ReadPropertyInteger('Provider');
        $microsoftDebugClient = null;
        if ($providerType === self::PROVIDER_MICROSOFT) {
            $microsoftDebugClient = new MicrosoftCalendarDebugHttpClient(
                $this->createTrustedCloudHttpClient(new MicrosoftGraphOriginPolicy())
            );
            $provider = new MicrosoftCalendarProvider(
                $microsoftDebugClient,
                $this->getMicrosoftAccessToken()
            );
        } else {
            $provider = $this->createProvider();
        }
        $events = $provider->getEvents(
            $this->calendarReference($calendar),
            new DateTimeImmutable('@' . $startTimestamp),
            new DateTimeImmutable('@' . $endTimestamp)
        );
        $this->SendSafeDebug('ProviderEvents', [
            'provider'   => $this->getProviderName($this->ReadPropertyInteger('Provider')),
            'start'      => (new DateTimeImmutable('@' . $startTimestamp))->format(DATE_ATOM),
            'end'        => (new DateTimeImmutable('@' . $endTimestamp))->format(DATE_ATOM),
            'eventCount' => count($events),
            'durationMs' => (int) round((microtime(true) - $startedAt) * 1000)
        ]);
        if ($providerType === self::PROVIDER_MICROSOFT && $microsoftDebugClient !== null) {
            $this->SendSafeDebug('MicrosoftGraphCalendarView', $microsoftDebugClient->diagnostics());
            $this->SendSafeDebug('MicrosoftMappedEvents', $this->microsoftMappedEventDiagnostics($events));
        } elseif ($providerType === self::PROVIDER_ICS) {
            $recurrenceDiagnostics = ICalendarRecurrence::diagnostics($events);
            if ($recurrenceDiagnostics['seriesCount'] > 0) {
                $this->SendSafeDebug('RecurrenceExpansion', $recurrenceDiagnostics);
            }
        }

        return $events;
    }

    /** @param array<string, mixed> $request @return array{tasks:list<array<string,mixed>>,deltaLink:string,fullSnapshot:bool} */
    private function synchronizeTasksForChild(array $request): array
    {
        $this->assertMicrosoftTaskOperation();
        return $this->microsoftTodoProvider()->getTasks(
            trim((string) ($request['TaskListID'] ?? '')),
            trim((string) ($request['DeltaLink'] ?? ''))
        );
    }

    /** @param array<string, mixed> $request @return array<string, mixed> */
    private function createTaskForChild(array $request): array
    {
        $this->assertMicrosoftTaskOperation();
        $task = $request['Task'] ?? null;
        if (!is_array($task) || array_is_list($task)) {
            throw new InvalidArgumentException('The Microsoft task data is invalid.');
        }
        return $this->microsoftTodoProvider()->createTask(
            trim((string) ($request['TaskListID'] ?? '')),
            $task
        );
    }

    /** @param array<string, mixed> $request @return array<string, mixed> */
    private function updateTaskForChild(array $request): array
    {
        $this->assertMicrosoftTaskOperation();
        $changes = $request['Changes'] ?? null;
        if (!is_array($changes) || array_is_list($changes)) {
            throw new InvalidArgumentException('The Microsoft task changes are invalid.');
        }
        return $this->microsoftTodoProvider()->updateTask(
            trim((string) ($request['TaskListID'] ?? '')),
            trim((string) ($request['TaskID'] ?? '')),
            $changes
        );
    }

    /** @param array<string, mixed> $request */
    private function deleteTaskForChild(array $request): bool
    {
        $this->assertMicrosoftTaskOperation();
        return $this->microsoftTodoProvider()->deleteTask(
            trim((string) ($request['TaskListID'] ?? '')),
            trim((string) ($request['TaskID'] ?? ''))
        );
    }

    /** @param array<string,mixed> $request @return list<array<string,mixed>> */
    private function listProviderAttachmentsForChild(array $request): array
    {
        $providerType = $this->ReadPropertyInteger('Provider');
        if (isset($request['TaskID'])) {
            if ($providerType !== self::PROVIDER_MICROSOFT) {
                throw new RuntimeException('This provider does not support task attachments.');
            }
            return $this->microsoftTodoProvider()->getAttachmentMetadata(
                (string) ($request['TaskListID'] ?? ''),
                (string) $request['TaskID']
            );
        }
        $calendarId = (string) ($request['CalendarID'] ?? '');
        $calendar = $this->resolveCalendar($calendarId);
        if ($calendarId === '' || ($calendar['id'] ?? '') !== $calendarId) {
            throw new RuntimeException('The attachment calendar could not be verified.');
        }
        $reference = $this->calendarReference($calendar);
        if ($providerType === self::PROVIDER_MICROSOFT) {
            // Use the trusted client directly; the normal event debug decorator is not
            // appropriate for private document metadata.
            $provider = new MicrosoftCalendarProvider(
                $this->createTrustedCloudHttpClient(new MicrosoftGraphOriginPolicy()),
                $this->getMicrosoftAccessToken()
            );
            return $provider->getAttachmentMetadata($reference, (string) ($request['EventReference'] ?? ''));
        }
        if ($providerType === self::PROVIDER_GOOGLE) {
            $provider = new GoogleCalendarProvider(
                $this->createTrustedCloudHttpClient(new GoogleCalendarOriginPolicy()),
                $this->getGoogleAccessToken()
            );
            return $provider->getAttachmentMetadata($reference, (string) ($request['EventReference'] ?? ''));
        }
        $uid = (string) ($request['UID'] ?? '');
        $recurrenceId = (string) ($request['RecurrenceID'] ?? '');
        $provider = $this->createProvider();
        if ($provider instanceof CalDAVProvider) {
            return $provider->getAttachmentMetadata(
                $reference,
                $uid,
                $recurrenceId,
                (string) ($request['ResourceURL'] ?? '')
            );
        }
        if ($provider instanceof ICalendarSubscriptionProvider) {
            return $provider->getAttachmentMetadata($reference, $uid, $recurrenceId);
        }
        throw new RuntimeException('This provider does not support attachment listing yet.');
    }

    /** @param array<string,mixed> $request @return array{name:string,contentType:string,content:string} */
    private function downloadProviderAttachmentForChild(array $request): array
    {
        $providerType = $this->ReadPropertyInteger('Provider');
        $attachmentId = (string) ($request['AttachmentID'] ?? '');
        if (isset($request['TaskID'])) {
            if ($providerType !== self::PROVIDER_MICROSOFT) {
                throw new RuntimeException('This provider does not support task attachments.');
            }
            return $this->encodeProviderAttachment($this->microsoftTodoProvider()->getAttachmentContent(
                (string) ($request['TaskListID'] ?? ''),
                (string) $request['TaskID'],
                $attachmentId
            ));
        }
        $calendarId = (string) ($request['CalendarID'] ?? '');
        $calendar = $this->resolveCalendar($calendarId);
        if ($calendarId === '' || ($calendar['id'] ?? '') !== $calendarId) {
            throw new RuntimeException('The attachment calendar could not be verified.');
        }
        $reference = $this->calendarReference($calendar);
        if ($providerType === self::PROVIDER_MICROSOFT) {
            $provider = new MicrosoftCalendarProvider(
                $this->createTrustedCloudHttpClient(new MicrosoftGraphOriginPolicy()),
                $this->getMicrosoftAccessToken()
            );
            return $this->encodeProviderAttachment($provider->getAttachmentContent(
                $reference,
                (string) ($request['EventReference'] ?? ''),
                $attachmentId
            ));
        }
        if ($providerType === self::PROVIDER_GOOGLE) {
            throw new RuntimeException('Google attachment access is not enabled.');
        }
        $provider = $this->createProvider();
        if ($provider instanceof CalDAVProvider) {
            return $this->encodeProviderAttachment($provider->getAttachmentContent(
                $reference,
                (string) ($request['UID'] ?? ''),
                (string) ($request['RecurrenceID'] ?? ''),
                $attachmentId,
                (string) ($request['ResourceURL'] ?? '')
            ));
        }
        if ($provider instanceof ICalendarSubscriptionProvider) {
            return $this->encodeProviderAttachment($provider->getAttachmentContent(
                $reference,
                (string) ($request['UID'] ?? ''),
                (string) ($request['RecurrenceID'] ?? ''),
                $attachmentId
            ));
        }
        throw new RuntimeException('This provider does not support attachment downloads yet.');
    }

    /** @param array<string,mixed> $request @return array{uploaded:bool} */
    private function uploadProviderAttachmentForChild(array $request): array
    {
        $name = $request['AttachmentName'] ?? null;
        $content = $request['AttachmentContent'] ?? null;
        if (!is_string($name) || !is_string($content)) {
            throw new InvalidArgumentException('Invalid attachment upload.');
        }
        // Revalidate at the account boundary before any provider I/O.
        IPSKalender\AttachmentUploadPolicy::validate($name, $content);
        $providerType = $this->ReadPropertyInteger('Provider');
        if (isset($request['TaskID'])) {
            if ($providerType !== self::PROVIDER_MICROSOFT) {
                throw new RuntimeException('This provider does not support task attachments.');
            }
            return $this->microsoftTodoProvider()->uploadAttachment(
                (string) ($request['TaskListID'] ?? ''),
                (string) $request['TaskID'],
                $name,
                $content
            );
        }
        $calendarId = (string) ($request['CalendarID'] ?? '');
        $calendar = $this->resolveCalendar($calendarId);
        if ($calendarId === '' || ($calendar['id'] ?? '') !== $calendarId) {
            throw new RuntimeException('The attachment calendar could not be verified.');
        }
        $reference = $this->calendarReference($calendar);
        if ($providerType === self::PROVIDER_MICROSOFT) {
            $provider = new MicrosoftCalendarProvider(
                $this->createTrustedCloudHttpClient(new MicrosoftGraphOriginPolicy()),
                $this->getMicrosoftAccessToken()
            );
            return $provider->uploadAttachment($reference, (string) ($request['EventReference'] ?? ''), $name, $content);
        }
        if (!in_array($providerType, [self::PROVIDER_APPLE, self::PROVIDER_CALDAV], true)) {
            throw new RuntimeException('This provider does not support attachment uploads.');
        }
        $provider = $this->createProvider();
        if (!$provider instanceof CalDAVProvider) {
            throw new RuntimeException('This provider does not support attachment uploads.');
        }
        return $provider->uploadAttachment(
            $reference,
            (string) ($request['UID'] ?? ''),
            (string) ($request['RecurrenceID'] ?? ''),
            (string) ($request['ResourceURL'] ?? ''),
            $name,
            $content
        );
    }

    /** @param array<string,mixed> $request @return array{deleted:bool,pendingVerification?:bool} */
    private function deleteProviderAttachmentForChild(array $request): array
    {
        $attachmentId = $request['AttachmentID'] ?? null;
        if (!is_string($attachmentId) || $attachmentId === '' || strlen($attachmentId) > 2048
            || preg_match('/[\x00-\x1f\x7f]/', $attachmentId)) {
            throw new InvalidArgumentException('Invalid attachment identity.');
        }
        $providerType = $this->ReadPropertyInteger('Provider');
        if (isset($request['TaskID'])) {
            if ($providerType !== self::PROVIDER_MICROSOFT) {
                throw new RuntimeException('This provider does not support task attachments.');
            }
            return $this->microsoftTodoProvider()->deleteAttachment(
                (string) ($request['TaskListID'] ?? ''),
                (string) $request['TaskID'],
                $attachmentId
            );
        }
        $calendarId = (string) ($request['CalendarID'] ?? '');
        $calendar = $this->resolveCalendar($calendarId);
        if ($calendarId === '' || ($calendar['id'] ?? '') !== $calendarId) {
            throw new RuntimeException('The attachment calendar could not be verified.');
        }
        $reference = $this->calendarReference($calendar);
        if ($providerType === self::PROVIDER_MICROSOFT) {
            $provider = new MicrosoftCalendarProvider(
                $this->createTrustedCloudHttpClient(new MicrosoftGraphOriginPolicy()),
                $this->getMicrosoftAccessToken()
            );
            return $provider->deleteAttachment($reference, (string) ($request['EventReference'] ?? ''), $attachmentId);
        }
        if (!in_array($providerType, [self::PROVIDER_APPLE, self::PROVIDER_CALDAV], true)) {
            throw new RuntimeException('This provider does not support attachment deletion.');
        }
        $provider = $this->createProvider();
        if (!$provider instanceof CalDAVProvider) {
            throw new RuntimeException('This provider does not support attachment deletion.');
        }
        return $provider->deleteAttachment(
            $reference,
            (string) ($request['UID'] ?? ''),
            (string) ($request['RecurrenceID'] ?? ''),
            (string) ($request['ResourceURL'] ?? ''),
            $attachmentId
        );
    }

    /** @param array<string,mixed> $file @return array{name:string,contentType:string,content:string} */
    private function encodeProviderAttachment(array $file): array
    {
        $name = $file['name'] ?? null;
        $type = $file['contentType'] ?? null;
        $content = $file['content'] ?? null;
        if (!is_string($name) || $name === '' || strlen($name) > 1024 || preg_match('//u', $name) !== 1
            || preg_match('/[\x00-\x1f\x7f]/', $name) || !is_string($type)
            || preg_match('/^[a-zA-Z0-9!#$&^_.+\-]+\/[a-zA-Z0-9!#$&^_.+\-]+$/D', $type) !== 1
            || !is_string($content) || strlen($content) > ICalendarAttachmentMetadata::MAX_DOWNLOAD_BYTES) {
            throw new RuntimeException('Invalid provider attachment content.');
        }
        return ['name' => $name, 'contentType' => $type, 'content' => base64_encode($content)];
    }

    private function assertMicrosoftTaskOperation(): void
    {
        if ($this->ReadPropertyInteger('Provider') !== self::PROVIDER_MICROSOFT) {
            throw new InvalidArgumentException('Microsoft To Do is only available for Microsoft accounts.');
        }
    }

    private function microsoftTodoProvider(): MicrosoftTodoProvider
    {
        return new MicrosoftTodoProvider(
            $this->createTrustedCloudHttpClient(new MicrosoftGraphOriginPolicy()),
            $this->getMicrosoftAccessToken()
        );
    }

    /**
     * Summarizes the normalized Microsoft events after provider mapping.
     *
     * @param list<array<string, mixed>> $events
     * @return array<string, mixed>
     */
    private function microsoftMappedEventDiagnostics(array $events): array
    {
        $typeCounts = [];
        $recurringSamples = [];
        $firstStart = '';
        $lastStart = '';

        foreach ($events as $event) {
            $type = strtolower(trim((string) ($event['recurrenceType'] ?? '')));
            if ($type === '') {
                $type = (bool) ($event['recurring'] ?? false) ? 'recurring-unknown' : 'single';
            }
            $typeCounts[$type] = ($typeCounts[$type] ?? 0) + 1;

            $start = trim((string) ($event['start'] ?? ''));
            if ($start !== '') {
                if ($firstStart === '' || strcmp($start, $firstStart) < 0) {
                    $firstStart = $start;
                }
                if ($lastStart === '' || strcmp($start, $lastStart) > 0) {
                    $lastStart = $start;
                }
            }

            if (!(bool) ($event['recurring'] ?? false) || count($recurringSamples) >= 50) {
                continue;
            }

            $recurringSamples[] = [
                'summary'        => $this->microsoftDebugSummary((string) ($event['summary'] ?? '')),
                'type'           => $type,
                'start'          => $start,
                'eventHash'      => $this->microsoftDebugReferenceHash((string) ($event['eventReference'] ?? '')),
                'seriesHash'     => $this->microsoftDebugReferenceHash((string) ($event['seriesId'] ?? '')),
                'occurrenceHash' => $this->microsoftDebugReferenceHash((string) ($event['occurrenceId'] ?? ''))
            ];
        }

        ksort($typeCounts, SORT_NATURAL);

        return [
            'eventCount'       => count($events),
            'typeCounts'       => $typeCounts,
            'firstStart'       => $firstStart,
            'lastStart'        => $lastStart,
            'recurringSamples' => $recurringSamples
        ];
    }

    private function microsoftDebugReferenceHash(string $value): string
    {
        $value = trim($value);
        return $value === '' ? '' : substr(hash('sha256', $value), 0, 12);
    }

    private function microsoftDebugSummary(string $summary): string
    {
        $summary = trim((string) preg_replace('/\s+/u', ' ', $summary));
        if ($summary === '') {
            return '';
        }

        return function_exists('mb_substr')
            ? mb_substr($summary, 0, 80, 'UTF-8')
            : substr($summary, 0, 80);
    }

    /**
     * Creates a temporary, paged transfer for the requested calendar events.
     *
     * @param array<string, mixed> $request
     * @return array{Token:string,PageCount:int,ItemCount:int,ExpiresAt:int,SyncToken?:string,Incremental?:bool}
     */
    private function beginEventsTransferForChild(array $request): array
    {
        $providerType = $this->ReadPropertyInteger('Provider');
        if (!in_array(
            $providerType,
            [self::PROVIDER_APPLE, self::PROVIDER_CALDAV, self::PROVIDER_GOOGLE, self::PROVIDER_MICROSOFT],
            true
        )) {
            return $this->CreateChunkedJsonTransfer(
                self::EVENT_TRANSFER_SCOPE,
                $this->getEventsForChild($request)
            );
        }

        $calendar = $this->resolveCalendar((string) ($request['CalendarID'] ?? ''));
        $startTimestamp = (int) ($request['Start'] ?? 0);
        $endTimestamp = (int) ($request['End'] ?? 0);
        if ($startTimestamp <= 0 || $endTimestamp <= $startTimestamp) {
            throw new InvalidArgumentException('The requested event time range is invalid.');
        }
        if (($endTimestamp - $startTimestamp) > 6 * 366 * 86400) {
            throw new InvalidArgumentException('The requested event time range is too large.');
        }

        $startedAt = microtime(true);
        $calendarReference = $this->calendarReference($calendar);
        $start = new DateTimeImmutable('@' . $startTimestamp);
        $end = new DateTimeImmutable('@' . $endTimestamp);
        $syncToken = trim((string) ($request['SyncToken'] ?? ''));
        $microsoftDebugClient = null;
        if ($providerType === self::PROVIDER_MICROSOFT) {
            $microsoftDebugClient = new MicrosoftCalendarDebugHttpClient(
                $this->createTrustedCloudHttpClient(new MicrosoftGraphOriginPolicy())
            );
            $synchronizer = new MicrosoftCalendarIncrementalSync(
                $microsoftDebugClient,
                $this->getMicrosoftAccessToken()
            );
            $debugName = 'MicrosoftEventSynchronization';
        } elseif ($providerType === self::PROVIDER_GOOGLE) {
            $accessToken = $this->getGoogleAccessToken();
            $httpClient = $this->createTrustedCloudHttpClient(new GoogleCalendarOriginPolicy());
            $provider = new GoogleCalendarProvider($httpClient, $accessToken);
            $synchronizer = new GoogleCalendarIncrementalSync($provider, $httpClient, $accessToken);
            $debugName = 'GoogleEventSynchronization';
        } else {
            $serverUrl = $providerType === self::PROVIDER_APPLE
                ? self::APPLE_CALDAV_URL
                : trim($this->ReadPropertyString('ServerURL'));
            $originPolicy = new CalDAVOriginPolicy($serverUrl);
            $httpClient = new CalendarHttpClient(
                max(5, min(120, $this->ReadPropertyInteger('RequestTimeout'))),
                $providerType === self::PROVIDER_APPLE ? true : $this->ReadPropertyBoolean('VerifyTLS'),
                trim($this->ReadPropertyString('Username')),
                $this->ReadPropertyString('Password'),
                $originPolicy
            );
            $provider = new CalDAVProvider($httpClient, $serverUrl, $originPolicy);
            $synchronizer = new CalDAVIncrementalSync($provider, $httpClient, $originPolicy);
            $debugName = 'CalDAVEventSynchronization';
        }
        $result = $synchronizer->synchronize($calendarReference, $start, $end, $syncToken);
        $nextSyncToken = trim((string) ($result['syncToken'] ?? ''));
        $items = $result['items'];
        $deletedCount = count(array_filter(
            $items,
            static fn (mixed $item): bool => is_array($item)
                && (bool) ($item['_syncDeleted'] ?? false)
        ));
        $recurringCount = count(array_filter(
            $items,
            static fn (mixed $item): bool => is_array($item)
                && ((bool) ($item['recurring'] ?? false)
                    || trim((string) ($item['seriesId'] ?? '')) !== '')
        ));
        $syncTokenAdvanced = $nextSyncToken !== ''
            && ($syncToken === '' || !hash_equals($syncToken, $nextSyncToken));

        $transfer = $this->CreateChunkedJsonTransfer(self::EVENT_TRANSFER_SCOPE, $items);
        $transfer['SyncToken'] = $nextSyncToken;
        $transfer['Incremental'] = $result['incremental'];
        $this->SendSafeDebug($debugName, [
            'requestedIncremental' => $syncToken !== '',
            'incremental'          => $result['incremental'],
            'fallbackToFull'       => $syncToken !== '' && !$result['incremental'],
            'itemCount'            => count($items),
            'deletedCount'         => $deletedCount,
            'recurringCount'       => $recurringCount,
            'syncTokenAvailable'   => $nextSyncToken !== '',
            'syncTokenAdvanced'    => $syncTokenAdvanced,
            'durationMs'           => (int) round((microtime(true) - $startedAt) * 1000)
        ]);
        if ($providerType === self::PROVIDER_MICROSOFT && $microsoftDebugClient !== null) {
            $graphDiagnostics = $microsoftDebugClient->diagnostics();
            if ((int) ($graphDiagnostics['requestCount'] ?? 0) > 0) {
                $this->SendSafeDebug('MicrosoftGraphCalendarView', $graphDiagnostics);
            }
            $mappedItems = array_values(array_filter(
                $items,
                static fn (mixed $item): bool => is_array($item)
                    && !(bool) ($item['_syncDeleted'] ?? false)
            ));
            $this->SendSafeDebug('MicrosoftMappedEvents', $this->microsoftMappedEventDiagnostics($mappedItems));
        }

        return $transfer;
    }

    /**
     * Reads one page from a previously created event transfer.
     *
     * @param array<string, mixed> $request
     * @return array{Token:string,Page:int,PageCount:int,ItemCount:int,Complete:bool,Items:list<mixed>}
     */
    private function readEventsTransferPageForChild(array $request): array
    {
        return $this->ReadChunkedJsonTransferPage(
            self::EVENT_TRANSFER_SCOPE,
            (string) ($request['Token'] ?? ''),
            (int) ($request['Page'] ?? -1)
        );
    }

    /**
     * Removes a completed or aborted event transfer.
     *
     * @param array<string, mixed> $request
     */
    private function finishEventsTransferForChild(array $request): bool
    {
        return $this->ClearChunkedJsonTransfer(
            self::EVENT_TRANSFER_SCOPE,
            (string) ($request['Token'] ?? '')
        );
    }

    /**
     * Returns one freshly written event through the provider-neutral direct lookup capability.
     *
     * @param array<string, mixed> $request
     * @return array<string, mixed>
     */
    private function getEventAfterWriteForChild(array $request): array
    {
        $calendar = $this->resolveCalendar((string) ($request['CalendarID'] ?? ''));
        $provider = $this->createProvider();
        if (!$provider instanceof CalendarEventLookupProviderInterface) {
            throw new RuntimeException('Direct event lookup is not supported by this calendar provider.');
        }

        return $provider->getEventForEdit(
            $this->calendarReference($calendar),
            $this->eventLookupIdentityForChild($request)
        );
    }

    /**
     * Resolves a detached task by stable identity without restricting its current date.
     *
     * Only explicit provider HTTP 404/410 responses confirm deletion. Missing,
     * ambiguous or recurring identities never release a pending task implicitly.
     *
     * @param array<string, mixed> $request
     * @return array{known: bool, event: array<string, mixed>|null}
     */
    private function checkPendingTaskForChild(array $request): array
    {
        $calendar = $this->resolveCalendar((string) ($request['CalendarID'] ?? ''));
        $provider = $this->createProvider();
        $identity = $this->eventLookupIdentityForChild($request);
        if (!$provider instanceof CalendarEventLookupProviderInterface
            || ($identity['eventReference'] === '' && $identity['resourceUrl'] === '' && $identity['uid'] === '')) {
            return ['known' => false, 'event' => null];
        }

        // Stored dates describe the previous location, not the current provider event.
        $identity['startTimestamp'] = 0;
        $identity['endTimestamp'] = 0;
        try {
            $event = $provider->getEventForEdit($this->calendarReference($calendar), $identity);
        } catch (Throwable $exception) {
            $error = CalendarProviderError::fromThrowable($exception);
            if (in_array($error['httpStatus'], [404, 410], true)) {
                return ['known' => true, 'event' => null];
            }
            throw $exception;
        }

        if ((bool) ($event['recurring'] ?? false)
            || trim((string) ($event['seriesId'] ?? '')) !== ''
            || trim((string) ($event['recurrenceId'] ?? '')) !== ''
            || ($identity['uid'] !== '' && !hash_equals($identity['uid'], (string) ($event['uid'] ?? '')))) {
            return ['known' => false, 'event' => null];
        }

        return ['known' => true, 'event' => $event];
    }

    /**
     * Returns the current provider version of one event before it is edited.
     *
     * Providers with the direct lookup capability resolve their own provider-specific
     * identity and fallback rules. Read-only ICS/Webcal providers keep the established
     * bounded range lookup in the gateway.
     *
     * @param array<string, mixed> $request
     * @return array<string, mixed>
     */
    private function getEventForEditForChild(array $request): array
    {
        $calendar = $this->resolveCalendar((string) ($request['CalendarID'] ?? ''));
        $provider = $this->createProvider();
        if ($provider instanceof CalendarEventLookupProviderInterface) {
            return $provider->getEventForEdit(
                $this->calendarReference($calendar),
                $this->eventLookupIdentityForChild($request)
            );
        }

        if (!$provider instanceof CalendarProviderInterface) {
            throw new RuntimeException('The selected event could not be verified by this calendar provider.');
        }

        [$rangeStart, $rangeEnd] = $this->eventEditLookupRange($request);
        $matches = array_values(array_filter(
            $provider->getEvents(
                $this->calendarReference($calendar),
                $rangeStart,
                $rangeEnd
            ),
            fn (mixed $event): bool => is_array($event)
                && $this->eventMatchesEditRequest($event, $request)
        ));

        if (count($matches) === 1) {
            return $matches[0];
        }
        if ($matches === []) {
            throw new RuntimeException(
                'The selected event is no longer available. Synchronize the calendar and try again.'
            );
        }

        throw new RuntimeException('The selected event could not be identified uniquely.');
    }

    /**
     * Converts the child gateway request into the provider-neutral event identity contract.
     *
     * @param array<string, mixed> $request
     * @return array<string, mixed>
     */
    private function eventLookupIdentityForChild(array $request): array
    {
        return [
            'eventReference' => trim((string) ($request['EventReference'] ?? '')),
            'resourceUrl'    => trim((string) ($request['ResourceURL'] ?? '')),
            'uid'            => trim((string) ($request['UID'] ?? '')),
            'seriesId'       => trim((string) ($request['SeriesID'] ?? '')),
            'occurrenceId'   => trim((string) ($request['OccurrenceID'] ?? '')),
            'originalStart'  => trim((string) ($request['OriginalStart'] ?? '')),
            'recurrenceId'   => trim((string) ($request['RecurrenceID'] ?? '')),
            'startTimestamp' => (int) ($request['Start'] ?? 0),
            'endTimestamp'   => (int) ($request['End'] ?? 0)
        ];
    }

    /**
     * Builds the narrow edit lookup range used by the ICS/Webcal fallback query.
     *
     * @param array<string, mixed> $request
     * @return array{0: DateTimeImmutable, 1: DateTimeImmutable}
     */
    private function eventEditLookupRange(array $request): array
    {
        $startTimestamp = (int) ($request['Start'] ?? 0);
        $endTimestamp = (int) ($request['End'] ?? 0);
        if ($startTimestamp <= 0) {
            throw new InvalidArgumentException('The selected event start is invalid.');
        }
        if ($endTimestamp <= $startTimestamp) {
            $endTimestamp = $startTimestamp + 1;
        }

        $rangeStart = max(1, $startTimestamp - 86400);
        $rangeEnd = $endTimestamp + 86400;
        if (($rangeEnd - $rangeStart) > 6 * 366 * 86400) {
            throw new InvalidArgumentException('The selected event time range is too large.');
        }

        return [
            new DateTimeImmutable('@' . $rangeStart),
            new DateTimeImmutable('@' . $rangeEnd)
        ];
    }

    /**
     * @param array<string, mixed> $event
     * @param array<string, mixed> $request
     */
    private function eventMatchesEditRequest(array $event, array $request): bool
    {
        $primaryIdentity = [
            'OccurrenceID'   => 'occurrenceId',
            'EventReference' => 'eventReference',
            'ResourceURL'    => 'resourceUrl',
            'UID'            => 'uid'
        ];
        $matchedPrimaryKey = '';
        foreach ($primaryIdentity as $requestKey => $eventKey) {
            $expected = trim((string) ($request[$requestKey] ?? ''));
            if ($expected === '') {
                continue;
            }
            $actual = trim((string) ($event[$eventKey] ?? ''));
            if ($actual === '') {
                continue;
            }
            if (!hash_equals($expected, $actual)) {
                return false;
            }
            $matchedPrimaryKey = $eventKey;
            break;
        }
        if ($matchedPrimaryKey === '') {
            return false;
        }

        foreach ([
            'OriginalStart' => 'originalStart',
            'RecurrenceID'  => 'recurrenceId'
        ] as $requestKey => $eventKey) {
            $expected = trim((string) ($request[$requestKey] ?? ''));
            $actual = trim((string) ($event[$eventKey] ?? ''));
            if ($expected !== '' && $actual !== '' && !hash_equals($expected, $actual)) {
                return false;
            }
        }

        return true;
    }

    /**
     * Verifies whether a recurring parent event still exists without turning a
     * provider-side deletion into an error response for the child calendar.
     *
     * @param array<string, mixed> $request
     * @return array{supported: bool, exists: bool}
     */
    private function checkRecurringSeriesForChild(array $request): array
    {
        $calendar = $this->resolveCalendar((string) ($request['CalendarID'] ?? ''));
        $provider = $this->createProvider();
        if (!$provider instanceof RecurringCalendarProviderInterface) {
            return ['supported' => false, 'exists' => false];
        }

        $seriesId = trim((string) ($request['SeriesID'] ?? ''));
        if ($seriesId === '') {
            throw new InvalidArgumentException('The recurring series ID is missing.');
        }

        try {
            $provider->getRecurringSeries(
                $this->calendarReference($calendar),
                $seriesId,
                trim((string) ($request['ResourceURL'] ?? ''))
            );
        } catch (Throwable $exception) {
            $httpStatus = property_exists($exception, 'httpStatus')
                ? (int) $exception->httpStatus
                : 0;
            if (in_array($httpStatus, [404, 410], true)) {
                return ['supported' => true, 'exists' => false];
            }

            throw $exception;
        }

        return ['supported' => true, 'exists' => true];
    }

    /**
     * @param array<string, mixed> $request
     * @return array<string, mixed>
     */
    private function getRecurringSeriesForChild(array $request): array
    {
        $calendar = $this->resolveCalendar((string) ($request['CalendarID'] ?? ''));
        $provider = $this->createProvider();
        if (!$provider instanceof RecurringCalendarProviderInterface) {
            throw new InvalidArgumentException('Recurring series are not supported by this calendar provider.');
        }

        return $provider->getRecurringSeries(
            $this->calendarReference($calendar),
            trim((string) ($request['SeriesID'] ?? '')),
            trim((string) ($request['ResourceURL'] ?? ''))
        );
    }

    /**
     * @param array<string, mixed> $request
     * @return array<string, mixed>
     */
    private function getRecurringFollowingForChild(array $request): array
    {
        $calendar = $this->resolveCalendar((string) ($request['CalendarID'] ?? ''));
        $provider = $this->createProvider();
        if (!$provider instanceof RecurringCalendarProviderInterface) {
            throw new InvalidArgumentException('Recurring series are not supported by this calendar provider.');
        }

        return $provider->getRecurringFollowing(
            $this->calendarReference($calendar),
            trim((string) ($request['SeriesID'] ?? '')),
            trim((string) ($request['OccurrenceID'] ?? '')),
            trim((string) ($request['OriginalStart'] ?? '')),
            trim((string) ($request['ResourceURL'] ?? ''))
        );
    }

    /**
     * @param array<string, mixed> $request
     * @return array<string, mixed>
     */
    private function createEventForChild(array $request): array
    {
        $calendar = $this->resolveCalendar((string) ($request['CalendarID'] ?? ''));
        $event = $request['Event'] ?? null;
        if (!is_array($event)) {
            throw new InvalidArgumentException('The event data is invalid.');
        }

        return $this->createProvider()->createEvent($this->calendarReference($calendar), $event);
    }

    /**
     * @param array<string, mixed> $request
     * @return array<string, mixed>
     */
    private function updateEventForChild(array $request): array
    {
        $calendar = $this->resolveCalendar((string) ($request['CalendarID'] ?? ''));
        $event = $request['Event'] ?? null;
        if (!is_array($event)) {
            throw new InvalidArgumentException('The event data is invalid.');
        }

        return $this->createProvider()->updateEvent(
            $this->calendarReference($calendar),
            trim((string) ($request['ResourceURL'] ?? '')),
            trim((string) ($request['ETag'] ?? '')),
            trim((string) ($request['UID'] ?? '')),
            $event,
            CalendarEventRecurrence::fromEvent(
                is_array($request['Recurrence'] ?? null) ? $request['Recurrence'] : []
            )
        );
    }

    /**
     * @param array<string, mixed> $request
     */
    private function deleteEventForChild(array $request): bool
    {
        $calendar = $this->resolveCalendar((string) ($request['CalendarID'] ?? ''));

        return $this->createProvider()->deleteEvent(
            $this->calendarReference($calendar),
            trim((string) ($request['ResourceURL'] ?? '')),
            trim((string) ($request['ETag'] ?? '')),
            trim((string) ($request['RecurrenceID'] ?? '')),
            CalendarEventRecurrence::fromEvent(
                is_array($request['Recurrence'] ?? null) ? $request['Recurrence'] : []
            )
        );
    }

    /**
     * @return array<string, mixed>
     */
    private function resolveCalendar(string $calendarId): array
    {
        $calendars = json_decode($this->ReadAttributeString('CachedCalendars'), true, 512, JSON_THROW_ON_ERROR);
        if (!is_array($calendars)) {
            $calendars = [];
        }
        if ($calendarId !== '') {
            foreach ($calendars as $calendar) {
                if (is_array($calendar) && (string) ($calendar['id'] ?? '') === $calendarId
                    && $this->calendarReference($calendar) !== '') {
                    return $calendar;
                }
            }
        }
        $fallback = $this->singleCalendarFallback($calendars);
        if ($fallback !== null) {
            return $fallback;
        }

        $calendars = $this->discoverCalendars();
        if ($calendarId !== '') {
            foreach ($calendars as $calendar) {
                if ((string) ($calendar['id'] ?? '') === $calendarId
                    && $this->calendarReference($calendar) !== '') {
                    return $calendar;
                }
            }
        }
        $fallback = $this->singleCalendarFallback($calendars);
        if ($fallback !== null) {
            return $fallback;
        }

        if ($calendarId === '') {
            throw new InvalidArgumentException('The calendar ID is missing.');
        }

        throw new RuntimeException('The selected calendar is no longer available in this account.');
    }

    /**
     * A single-feed ICS/Webcal account always exposes exactly one calendar.
     * Keep an existing child usable when its gateway or the feed URL changes
     * and its URL-derived calendar ID is missing or no longer matches.
     *
     * @param array<mixed> $calendars
     * @return array<string, mixed>|null
     */
    private function singleCalendarFallback(array $calendars): ?array
    {
        if ($this->ReadPropertyInteger('Provider') !== self::PROVIDER_ICS) {
            return null;
        }

        $available = array_values(array_filter(
            $calendars,
            fn (mixed $calendar): bool => is_array($calendar) && $this->calendarReference($calendar) !== ''
        ));
        if (count($available) !== 1) {
            return null;
        }

        $this->SendSafeDebug(
            'CalendarResolution',
            'Using the only calendar exposed by the ICS/Webcal account because the stored calendar ID is missing or no longer matches.'
        );

        return $available[0];
    }

    /**
     * @param array<string, mixed> $calendar
     */
    private function calendarReference(array $calendar): string
    {
        return trim((string) ($calendar['reference'] ?? $calendar['url'] ?? ''));
    }

    private function encodeResponse(
        bool $success,
        string $operation,
        string $requestID,
        mixed $payload = null,
        string $error = '',
        string $errorType = ''
    ): string {
        $response = [
            'Success'   => $success,
            'Operation' => $operation,
            'RequestID' => $requestID,
            'Payload'   => $payload,
            'Error'     => $error
        ];
        if ($errorType !== '') {
            $response['ErrorType'] = $errorType;
        }

        return json_encode(
            $response,
            JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR
        );
    }
}
