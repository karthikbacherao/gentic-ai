import {
  defineConfig
} from "../../../../chunk-ZJWUTLXJ.mjs";
import {
  init_esm
} from "../../../../chunk-D2EOVFY5.mjs";

// trigger.config.ts
init_esm();
var trigger_config_default = defineConfig({
  project: "proj_ohcumatmjsgftdakyidv",
  runtime: "node",
  logLevel: "log",
  // The max compute seconds a task is allowed to run. If the task run exceeds this duration, it will be stopped.
  // You can override this on an individual task.
  // See https://trigger.dev/docs/runs/max-duration
  maxDuration: 3600,
  retries: {
    enabledInDev: true,
    default: {
      maxAttempts: 3,
      minTimeoutInMs: 1e3,
      maxTimeoutInMs: 1e4,
      factor: 2,
      randomize: true
    }
  },
  dirs: ["./src/jobs"],
  // Add the extensions array
  build: {}
  // Next.js App Router endpoint config
  // next: {
  //   appDir: "./src/app",
  //   endpoint: "/api/trigger",
  // },
  // Optional: include additional files or globs your jobs need
  // includeFiles: ["./src/lib/**/*"],
});
var resolveEnvVars = void 0;
export {
  trigger_config_default as default,
  resolveEnvVars
};
//# sourceMappingURL=trigger.config.mjs.map
