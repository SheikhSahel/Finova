declare module '@vitest/expect' {
  interface Assertion<T = any> {
    toHaveNoViolations(): { pass: boolean; message(): string }
  }

  interface AsymmetricMatchersContaining {
    toHaveNoViolations(): { pass: boolean; message(): string }
  }
}
