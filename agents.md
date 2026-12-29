# General

- Prefer ECS design patterns to implement new features.
- Don't allocate objects, functions or arrays in hot paths like game ticks. Be generally mindful of allocating
  data that could lead to unnecessary garbage collector cleanups.
- Keep runtime validation of external input minimal. Prefer validating authored content in tooling instead.
- Treat game logic and rendering as separate concerns. All implementations must be able to run their logic without
  rendering. Their renderer should be provided as an optional module or rendering system.

# Unit Testing

- Use `describe()` blocks for:
  - Modules like classes or individual files
  - Individual units that require more than one test

  ```ts
  describe('Foo', () => {
    describe('foo()', () => {
      // Tests for Foo.foo()
    });
    
    describe('bar()', () => {
      // Tests for Foo.bar()
    });
  });
  ```

  You are free to omit `describe()` blocks for units where it would create unnecessary bloat. For example, if there
  are only 2-3 tests across the entire file.
