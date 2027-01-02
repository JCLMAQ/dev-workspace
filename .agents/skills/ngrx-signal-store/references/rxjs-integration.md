# RxJS Integration, SignalMethod & DeepComputed

## rxMethod (@ngrx/signals/rxjs-interop)

Standalone factory for managing side effects with RxJS. Accepts RxJS operator chain, returns a reactive method.

```ts
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { map, pipe, tap } from 'rxjs';

readonly logDoubledNumber = rxMethod<number>(
  pipe(
    map((num) => num * 2),
    tap(console.log)
  )
);
```

### Input Types

```ts
// Static value
this.logDoubledNumber(1); // output: 2

// Signal
const num = signal(10);
this.logDoubledNumber(num); // output: 20, then re-runs on changes

// Computation function
const num1 = signal(10);
const num2 = signal(20);
this.logSum(() => ({ a: num1(), b: num2() })); // output: 30

// Observable
this.logDoubledNumber(of(100, 200, 300)); // output: 200, 400, 600
this.logDoubledNumber(interval(2_000)); // output: 0, 2, 4, ...
```

### Handling API Calls

```ts
readonly loadBookById = rxMethod<string | null>(
  pipe(
    filter((id) => !!id && !this.bookMap()[id]),
    concatMap((id) => {
      return this.#booksService.getById(id).pipe(
        tapResponse({
          next: (book) => this.addBook(book),
          error: console.error,
        })
      );
    })
  )
);

constructor() {
  this.loadBookById(this.selectedBookId);
}
```

### Without Arguments

```ts
readonly loadAllBooks = rxMethod<void>(
  exhaustMap(() => {
    return this.#booksService.getAll().pipe(
      tapResponse({
        next: (books) => this.books.set(books),
        error: console.error,
      })
    );
  })
);

constructor() {
  this.loadAllBooks();
}
```

### Injector Hierarchies

When calling from a root service in a component context:

```ts
// In constructor (has injection context) - auto cleanup
this.#numbersService.log(num1$);

// In ngOnInit (no injection context) - needs explicit injector
this.#numbersService.log(num2$, { injector: this.#injector });
```

### Manual Cleanup

```ts
// Destroy entire reactive method
this.logNumber.destroy();

// Destroy specific call
const num1Ref = this.logNumber(num1$);
num1Ref.destroy();
```

### Initialization Outside Injection Context

```ts
ngOnInit(): void {
  const logNumber = rxMethod<number>(tap(console.log), {
    injector: this.#injector,
  });
  logNumber(10);
}
```

## signalMethod (@ngrx/signals)

`rxMethod` without RxJS - smaller bundle size. Accepts a callback, returns a processor function.

```ts
import { signalMethod } from '@ngrx/signals';

readonly logDoubledNumber = signalMethod<number>((num) => {
  const double = num * 2;
  console.log(double);
});
```

### Input Types

```ts
// Static value
this.logDoubledNumber(1); // output: 2

// Signal
const num = signal(2);
this.logDoubledNumber(num); // output: 4, re-runs on changes

// Computation function
const num1 = signal(1);
const num2 = signal(2);
this.logSum(() => ({ a: num1(), b: num2() })); // output: 3
```

### Key Advantages over `effect`

- **Flexible Input**: Accepts static values, not just Signals
- **No Injection Context Required**: Processor function can be called anywhere
- **Explicit Tracking**: Only the provided Signal or computation signals are tracked; signals inside the processor stay untracked

### signalMethod vs rxMethod

Use `signalMethod` when you don't need RxJS operators (smaller bundle). Use `rxMethod` when you need race condition handling (`switchMap`, `concatMap`, `debounceTime`, etc.).

## deepComputed (@ngrx/signals)

Creates a `DeepSignal` from a computed object:

```ts
import { deepComputed } from '@ngrx/signals';

const limit = signal(25);
const offset = signal(0);
const totalItems = signal(100);

const pagination = deepComputed(() => ({
  currentPage: Math.floor(offset() / limit()) + 1,
  pageSize: limit(),
  totalPages: Math.ceil(totalItems() / limit()),
}));

console.log(pagination()); // { currentPage: 1, pageSize: 25, totalPages: 4 }
console.log(pagination.currentPage()); // 1
console.log(pagination.pageSize()); // 25
console.log(pagination.totalPages()); // 4
```

Nested signals are generated lazily on first access.
