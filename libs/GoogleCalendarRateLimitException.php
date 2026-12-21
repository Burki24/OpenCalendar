<?php

declare(strict_types=1);

namespace IPSKalender;

use RuntimeException;

/** Identifies throttled Google event transfers independently of the translated error message. */
final class GoogleCalendarRateLimitException extends RuntimeException
{
    public const ERROR_TYPE = 'GoogleRateLimit';
}
