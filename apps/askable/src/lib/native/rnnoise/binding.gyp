{
  "targets": [
    {
      "target_name": "rnnoise",
			"sources": [
        "src/rnnoise_addon.cc",
			],
      "include_dirs": [
        "<!@(node -p \"require('node-addon-api').include\")",
        "../../../../vendor/rnnoise/include",
        "../../../../vendor/rnnoise/src"
      ],
      "dependencies": [
        "<!(node -p \"require('node-addon-api').gyp\")"
      ],
      "cflags!": [ "-fno-exceptions" ],
      "cflags_cc!": [ "-fno-exceptions" ],
      "defines": [ "NAPI_DISABLE_CPP_EXCEPTIONS" ],
      "libraries": [
        "<(module_root_dir)/../../../../vendor/rnnoise/.libs/librnnoise.a"
      ],
      "conditions": [
        ["OS==\"mac\"", {
          "xcode_settings": {
            "GCC_ENABLE_CPP_EXCEPTIONS": "NO",
            "CLANG_CXX_LIBRARY": "libc++",
            "MACOSX_DEPLOYMENT_TARGET": "11.0"
          }
        }]
      ]
    }
  ]
}

