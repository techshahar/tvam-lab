# Local server for the lab website (Windows, built-in PowerShell; nothing to install).
# Serves the site at http://localhost:8000 and lets admin.html save changes to the files in this folder.
# Only this computer can reach it. Close the window to stop it.

$ErrorActionPreference = 'Stop'
$root = (Split-Path -Parent $MyInvocation.MyCommand.Path).TrimEnd('\') + '\'
$port = 8000

$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$port/")
try { $listener.Start() }
catch {
  Write-Host "Port $port is already in use. Close any other window running the site, then try again."
  Read-Host 'Press Enter to close'
  exit 1
}

Write-Host ''
Write-Host "  Lab site:   http://localhost:$port/"
Write-Host "  Admin page: http://localhost:$port/admin.html"
Write-Host ''
Write-Host '  Keep this window open while you work. Close it to stop the site.'
Write-Host ''
Start-Process "http://localhost:$port/admin.html"

$types = @{
  '.html' = 'text/html; charset=utf-8'; '.css' = 'text/css; charset=utf-8'; '.js' = 'text/javascript; charset=utf-8'
  '.json' = 'application/json; charset=utf-8'; '.svg' = 'image/svg+xml'; '.png' = 'image/png'; '.jpg' = 'image/jpeg'
  '.jpeg' = 'image/jpeg'; '.gif' = 'image/gif'; '.webp' = 'image/webp'; '.ico' = 'image/x-icon'; '.mp4' = 'video/mp4'; '.md' = 'text/plain; charset=utf-8'
}

function Send($ctx, [int]$code, [byte[]]$bytes, [string]$type) {
  $res = $ctx.Response
  $res.StatusCode = $code
  $res.ContentType = $type
  $res.Headers.Add('Cache-Control', 'no-store')
  $res.ContentLength64 = $bytes.Length
  $res.OutputStream.Write($bytes, 0, $bytes.Length)
  $res.Close()
}
function SendText($ctx, [int]$code, [string]$msg) { Send $ctx $code ([Text.Encoding]::UTF8.GetBytes($msg)) 'text/plain; charset=utf-8' }

while ($listener.IsListening) {
  $ctx = $listener.GetContext()
  $req = $ctx.Request
  try {
    $path = [Uri]::UnescapeDataString($req.Url.AbsolutePath)

    if ($path -eq '/__ping') { SendText $ctx 200 'ok'; continue }

    if ($path -eq '/__save') {
      # The custom header blocks other websites from saving here (browsers won't send it cross-site without permission).
      if ($req.HttpMethod -ne 'POST' -or $req.Headers['X-Lab-Admin'] -ne '1') { SendText $ctx 403 'Not allowed'; continue }
      $rel = [string]$req.QueryString['path']
      if ($rel -ne 'content.json' -and $rel -notmatch '^assets/uploads/[A-Za-z0-9._-]+$') { SendText $ctx 400 'That file name is not allowed'; continue }
      $dest = Join-Path $root ($rel -replace '/', '\')
      New-Item -ItemType Directory -Force -Path (Split-Path $dest) | Out-Null
      if ($rel -eq 'content.json' -and (Test-Path $dest)) { Copy-Item $dest "$dest.bak" -Force }
      $ms = New-Object IO.MemoryStream
      $req.InputStream.CopyTo($ms)
      [IO.File]::WriteAllBytes($dest, $ms.ToArray())
      Write-Host ("  Saved " + $rel + "  (" + (Get-Date -Format 'HH:mm:ss') + ")")
      SendText $ctx 200 'saved'
      continue
    }

    if ($path.EndsWith('/')) { $path += 'index.html' }
    $file = [IO.Path]::GetFullPath((Join-Path $root ($path.TrimStart('/') -replace '/', '\')))
    if (-not $file.StartsWith($root, [StringComparison]::OrdinalIgnoreCase) -or -not (Test-Path $file -PathType Leaf)) { SendText $ctx 404 'Not found'; continue }
    $type = $types[[IO.Path]::GetExtension($file).ToLower()]
    if (-not $type) { $type = 'application/octet-stream' }
    Send $ctx 200 ([IO.File]::ReadAllBytes($file)) $type
  }
  catch {
    try { SendText $ctx 500 $_.Exception.Message } catch {}
  }
}
