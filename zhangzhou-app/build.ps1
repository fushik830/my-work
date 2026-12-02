# 漫步漳州 · 离线构建脚本（无需 Gradle / 联网）
# 依赖本机 Android SDK build-tools 34.0.0 与 JDK 21
$ErrorActionPreference = 'Stop'

$root = $PSScriptRoot
$sdk  = 'C:\Users\fushik\Documents\Trae-CN\temp_20261019_02\android-sdk'
$bt   = Join-Path $sdk 'build-tools\34.0.0'
$btNew = Join-Path $sdk 'build-tools\36.0.0'
$jar  = Join-Path $sdk 'platforms\android-34\android.jar'
$jdk  = 'D:\java21'

$env:JAVA_HOME = $jdk
$env:Path = "$jdk\bin;$env:Path"

$app    = Join-Path $root 'app'
$build  = Join-Path $root 'build'
$dist   = Join-Path $root 'dist'
$ks     = Join-Path $root 'keystore\zhangzhou.jks'
$alias  = 'zhangzhou'
$storePass = 'zhangzhou2026'
$outApk = Join-Path $dist '漫步漳州-v1.0.1.apk'

Write-Host '==> 清理 build 目录'
if (Test-Path $build) { Remove-Item -Recurse -Force $build }
New-Item -ItemType Directory -Path $build, (Join-Path $build 'gen'), (Join-Path $build 'classes'), (Join-Path $build 'dex'), $dist -Force | Out-Null

Write-Host '==> 编译资源 (aapt2 compile)'
& (Join-Path $bt 'aapt2.exe') compile --dir (Join-Path $app 'res') -o (Join-Path $build 'res.zip')
if ($LASTEXITCODE -ne 0) { throw 'aapt2 compile 失败' }

Write-Host '==> 链接资源与清单 (aapt2 link)'
& (Join-Path $bt 'aapt2.exe') link `
    -o (Join-Path $build 'base.apk') `
    -I $jar `
    --manifest (Join-Path $app 'AndroidManifest.xml') `
    --auto-add-overlay `
    (Join-Path $build 'res.zip') `
    -A (Join-Path $app 'assets') `
    --java (Join-Path $build 'gen') `
    --min-sdk-version 23 `
    --target-sdk-version 34 `
    --version-code 2 `
    --version-name '1.0.1'
if ($LASTEXITCODE -ne 0) { throw 'aapt2 link 失败' }

Write-Host '==> 编译 Java'
$sources = @(Get-ChildItem (Join-Path $app 'src') -Recurse -Filter *.java | ForEach-Object FullName)
$sources += @(Get-ChildItem (Join-Path $build 'gen') -Recurse -Filter *.java | ForEach-Object FullName)
& (Join-Path $jdk 'bin\javac.exe') -encoding UTF-8 -source 8 -target 8 -nowarn `
    -classpath $jar -d (Join-Path $build 'classes') $sources
if ($LASTEXITCODE -ne 0) { throw 'javac 失败' }

Write-Host '==> 生成 classes.dex (d8)'
$classes = @(Get-ChildItem (Join-Path $build 'classes') -Recurse -Filter *.class | ForEach-Object FullName)
& (Join-Path $btNew 'd8.bat') --release --min-api 23 --lib $jar --output (Join-Path $build 'dex') $classes
if ($LASTEXITCODE -ne 0) { throw 'd8 失败' }

Write-Host '==> 合并 dex 到 APK'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip = [System.IO.Compression.ZipFile]::Open((Join-Path $build 'base.apk'), 'Update')
[void][System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile(
    $zip, (Join-Path $build 'dex\classes.dex'), 'classes.dex',
    [System.IO.Compression.CompressionLevel]::Optimal)
$zip.Dispose()

Write-Host '==> 修正 assets 路径分隔符（aapt2 在 Windows 上会写成反斜杠）'
& py (Join-Path $root 'tools\fix_asset_paths.py') (Join-Path $build 'base.apk')
if ($LASTEXITCODE -ne 0) { throw 'assets 路径修正失败' }

Write-Host '==> 对齐 (zipalign)'
& (Join-Path $bt 'zipalign.exe') -f 4 (Join-Path $build 'base.apk') (Join-Path $build 'aligned.apk')
if ($LASTEXITCODE -ne 0) { throw 'zipalign 失败' }

Write-Host '==> 准备签名密钥'
if (-not (Test-Path $ks)) {
    New-Item -ItemType Directory -Path (Split-Path $ks) -Force | Out-Null
    & (Join-Path $jdk 'bin\keytool.exe') -genkeypair -v `
        -keystore $ks -alias $alias -keyalg RSA -keysize 2048 -validity 10000 `
        -storepass $storePass -keypass $storePass `
        -dname 'CN=Manbu Zhangzhou, OU=Student Project, O=Manbu, L=Zhangzhou, ST=Fujian, C=CN'
    if ($LASTEXITCODE -ne 0) { throw 'keytool 失败' }
}

Write-Host '==> 签名 (apksigner)'
if (Test-Path $outApk) { Remove-Item -Force $outApk }
& (Join-Path $bt 'apksigner.bat') sign `
    --ks $ks --ks-key-alias $alias `
    --ks-pass "pass:$storePass" --key-pass "pass:$storePass" `
    --out $outApk (Join-Path $build 'aligned.apk')
if ($LASTEXITCODE -ne 0) { throw 'apksigner 签名失败' }

Write-Host '==> 校验签名'
& (Join-Path $bt 'apksigner.bat') verify --print-certs $outApk
if ($LASTEXITCODE -ne 0) { throw 'apksigner 校验失败' }

$size = [math]::Round((Get-Item $outApk).Length / 1MB, 2)
Write-Host "==> 完成：$outApk（$size MB）"

