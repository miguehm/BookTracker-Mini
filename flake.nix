{
  description = "BookTracker web + Capacitor shell (JDK 17 + Android SDK 36)";

  inputs.nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";

  outputs = { self, nixpkgs }:
    let
      system = "x86_64-linux";
      pkgs = import nixpkgs {
        inherit system;
        config = {
          allowUnfree = true;
          android_sdk.accept_license = true;
        };
      };
      android = pkgs.androidenv.composeAndroidPackages {
        platformVersions = [ "36" ];
        buildToolsVersions = [ "36.0.0" "35.0.0" ];
        includeEmulator = false;
        includeSystemImages = false;
        includeNDK = false;
      };
    in
    {
      devShells.${system}.default = pkgs.mkShell {
        packages = [
          pkgs.jdk21
          android.androidsdk
          pkgs.nodejs
          pkgs.git
          pkgs.unzip
        ];
        shellHook = ''
          export ANDROID_SDK_ROOT="${android.androidsdk}/libexec/android-sdk"
          export ANDROID_HOME="$ANDROID_SDK_ROOT"
          export PATH="$ANDROID_HOME/platform-tools:$PATH"
          echo "JDK: $(java -version 2>&1 | head -1)"
          echo "SDK: $ANDROID_HOME"
          echo "Web:  npm run build && npx cap sync android"
          echo "APK:  cd android && ./gradlew assembleDebug"
        '';
      };
    };
}
