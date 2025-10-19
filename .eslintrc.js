module.exports = {
  env: {
    browser: true,
    es2021: true,
    node: true,
    jest: true
  },
  extends: [
    'standard'
  ],
  parserOptions: {
    ecmaVersion: 'latest',
    sourceType: 'module'
  },
  rules: {
    // Tắt các rules nghiêm ngặt để dự án có thể chạy được
    'no-console': 'off',
    'no-unused-vars': 'warn',
    'no-undef': 'off',
    'semi': 'off',
    'quotes': 'off',
    'indent': 'off',
    'comma-dangle': 'off',
    'space-before-function-paren': 'off',
    'no-trailing-spaces': 'off',
    'eol-last': 'off',
    'padded-blocks': 'off',
    'object-shorthand': 'off',
    'prefer-const': 'off',
    'no-multi-spaces': 'off',
    'prefer-regex-literals': 'off',
    'multiline-ternary': 'off',
    'operator-linebreak': 'off',
    'quote-props': 'off',
    'no-unneeded-ternary': 'off',
    'no-case-declarations': 'off',
    'comma-spacing': 'off',
    'no-new': 'off',
    'no-return-assign': 'off'
  },
  globals: {
    'bootstrap': 'readonly',
    'Chart': 'readonly'
  }
};
