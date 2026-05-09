import type { PlopTypes } from "@turbo/gen";

// Learn more about Turborepo Generators at https://turbo.build/repo/docs/core-concepts/monorepos/code-generation

export default function generator(plop: PlopTypes.NodePlopAPI): void {
  // A simple generator to add a new React component to the internal core library
  plop.setGenerator("core-lib", {
    description: "Adds a new library",
    prompts: [
      {
        type: "input",
        name: "name",
        message: "What is the name of the library?",
      },
    ],
    actions: [
      {
        type: "add",
        path: "src/{{kebabCase name}}.ts",
        templateFile: "templates/library.hbs",
      },
      {
        type: "append",
        path: "package.json",
        pattern: /"exports": {(?<insertion>)/g,
        template: '    "./{{kebabCase name}}": "./src/{{kebabCase name}}.ts",',
      },
    ],
  });
}
