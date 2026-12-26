const quote = (files) => files.map((file) => JSON.stringify(file)).join(' ')

export default {
  '*.{js,mjs,cjs,ts,mts,tsx,vue}': (files) => {
    const commands = [`eslint --fix ${quote(files)}`]
    const vueFiles = files.filter((file) => file.endsWith('.vue'))

    if (vueFiles.length > 0) {
      commands.push(`stylelint --fix ${quote(vueFiles)}`)
    }

    commands.push(`prettier --write ${quote(files)}`)
    return commands
  },
  '*.{css,scss}': (files) => [
    `stylelint --fix ${quote(files)}`,
    `prettier --write ${quote(files)}`,
  ],
  '*.{json,md,yml,yaml,html}': (files) => `prettier --write ${quote(files)}`,
}
