#include <napi.h>
#include <array>

extern "C" {
#include "rnnoise.h"
}

namespace {

// RNNoise expects 480 float samples per frame (10ms @ 48kHz)
constexpr int kRnnoiseFrameSize = 480;

class RNNoiseProcessor : public Napi::ObjectWrap<RNNoiseProcessor> {
 public:
  static Napi::Object Init(Napi::Env env, Napi::Object exports) {
    Napi::Function func = DefineClass(
      env,
      "RNNoiseProcessor",
      {
        InstanceMethod("processFrame", &RNNoiseProcessor::ProcessFrame),
      }
    );

    constructor = Napi::Persistent(func);
    constructor.SuppressDestruct();
    exports.Set("RNNoiseProcessor", func);
    return exports;
  }

  RNNoiseProcessor(const Napi::CallbackInfo& info) : Napi::ObjectWrap<RNNoiseProcessor>(info) {
    Napi::Env env = info.Env();

    // Optional: custom model path string.
    // If not provided, RNNoise uses the built-in model compiled into rnnoise_data.c.
    st_ = rnnoise_create(nullptr);
    if (!st_) {
      Napi::Error::New(env, "rnnoise_create failed").ThrowAsJavaScriptException();
      return;
    }
  }

  ~RNNoiseProcessor() override {
    if (st_) {
      rnnoise_destroy(st_);
      st_ = nullptr;
    }
  }

 private:
  Napi::Value ProcessFrame(const Napi::CallbackInfo& info) {
    Napi::Env env = info.Env();
    if (info.Length() < 1 || !info[0].IsTypedArray()) {
      Napi::TypeError::New(env, "processFrame expects a Float32Array").ThrowAsJavaScriptException();
      return env.Null();
    }

    Napi::TypedArray ta = info[0].As<Napi::TypedArray>();
    if (ta.TypedArrayType() != napi_float32_array) {
      Napi::TypeError::New(env, "processFrame expects a Float32Array").ThrowAsJavaScriptException();
      return env.Null();
    }

    Napi::Float32Array input = ta.As<Napi::Float32Array>();
    if (static_cast<int>(input.ElementLength()) != kRnnoiseFrameSize) {
      Napi::RangeError::New(env, "RNNoise frame must be 480 samples (Float32Array length 480)")
        .ThrowAsJavaScriptException();
      return env.Null();
    }

    Napi::Float32Array output = Napi::Float32Array::New(env, kRnnoiseFrameSize);

    // Avoid passing JS-managed buffers directly into the RNNoise C code.
    // Copy into aligned native buffers, run RNNoise, then copy back to JS output.
    alignas(16) std::array<float, kRnnoiseFrameSize> inBuf{};
    alignas(16) std::array<float, kRnnoiseFrameSize> outBuf{};

    for (int i = 0; i < kRnnoiseFrameSize; i++) {
      inBuf[static_cast<size_t>(i)] = input[static_cast<uint32_t>(i)];
    }

    rnnoise_process_frame(st_, outBuf.data(), inBuf.data());

    for (int i = 0; i < kRnnoiseFrameSize; i++) {
      output[static_cast<uint32_t>(i)] = outBuf[static_cast<size_t>(i)];
    }
    return output;
  }

  DenoiseState* st_{nullptr};
  static Napi::FunctionReference constructor;
};

Napi::FunctionReference RNNoiseProcessor::constructor;

Napi::Object InitAll(Napi::Env env, Napi::Object exports) {
  return RNNoiseProcessor::Init(env, exports);
}

}  // namespace

NODE_API_MODULE(rnnoise, InitAll)

