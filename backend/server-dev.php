<?php

/**
 * Router para el servidor embebido de PHP (php -S) en desarrollo.
 *
 * Igual que `php artisan serve`, pero sirve los archivos de /storage con
 * soporte de peticiones Range (HTTP 206). iOS/AVPlayer lo exige para
 * reproducir vídeo y audio; sin él, la media no se reproduce en el iPhone.
 *
 * Uso: php -S 0.0.0.0:8000 -t public server-dev.php
 */

$uri = urldecode(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?? '/');
$publicPath = __DIR__ . '/public';
$file = realpath($publicPath . $uri);

if ($uri !== '/' && str_starts_with($uri, '/storage/') && $file && is_file($file)) {
    serveWithRange($file);
    return true;
}

if ($uri !== '/' && file_exists($publicPath . $uri)) {
    return false;
}

require_once $publicPath . '/index.php';

function serveWithRange(string $file): void
{
    $types = [
        'jpg' => 'image/jpeg', 'jpeg' => 'image/jpeg', 'png' => 'image/png', 'webp' => 'image/webp', 'gif' => 'image/gif',
        'mp4' => 'video/mp4', 'mov' => 'video/quicktime', 'm4v' => 'video/x-m4v', 'webm' => 'video/webm',
        'mp3' => 'audio/mpeg', 'm4a' => 'audio/mp4', 'aac' => 'audio/aac', 'wav' => 'audio/wav', 'ogg' => 'audio/ogg',
    ];
    $ext = strtolower(pathinfo($file, PATHINFO_EXTENSION));
    $size = filesize($file);
    $start = 0;
    $end = $size - 1;

    header('Content-Type: ' . ($types[$ext] ?? 'application/octet-stream'));
    header('Accept-Ranges: bytes');

    if (isset($_SERVER['HTTP_RANGE']) && preg_match('/bytes=(\d*)-(\d*)/', $_SERVER['HTTP_RANGE'], $m)) {
        if ($m[1] === '' && $m[2] !== '') {
            $start = max(0, $size - (int) $m[2]);
        } else {
            $start = (int) $m[1];
            if ($m[2] !== '') $end = min((int) $m[2], $size - 1);
        }
        if ($start > $end || $start >= $size) {
            http_response_code(416);
            header("Content-Range: bytes */{$size}");
            return;
        }
        http_response_code(206);
        header("Content-Range: bytes {$start}-{$end}/{$size}");
    }

    $length = $end - $start + 1;
    header('Content-Length: ' . $length);
    if ($_SERVER['REQUEST_METHOD'] === 'HEAD') return;

    $fp = fopen($file, 'rb');
    fseek($fp, $start);
    while ($length > 0 && !feof($fp)) {
        $chunk = fread($fp, min(8192, $length));
        echo $chunk;
        $length -= strlen($chunk);
        flush();
    }
    fclose($fp);
}
