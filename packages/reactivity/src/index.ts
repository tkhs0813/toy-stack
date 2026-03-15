type EffectFn = () => void;
type Effect = {
  execute: () => void;
  deps: Set<Set<Effect>>;
};

let currentEffect: Effect | null = null;
let isBatching = false;
const pendingEffects = new Set<Effect>();

export function signal<T>(initialValue: T) {
  let value = initialValue;

  const subscribers = new Set<Effect>();

  function get(): T {
    if (currentEffect) {
      subscribers.add(currentEffect);
      currentEffect.deps.add(subscribers);
    }

    return value;
  }

  function set(newValue: T): void {
    if (Object.is(value, newValue)) return;
    value = newValue;
    for (const effect of [...subscribers]) {
      if (isBatching) {
        pendingEffects.add(effect);
      } else {
        effect.execute();
      }
    }
  }

  return { get, set };
}

export function effect(fn: EffectFn): void {
  const e: Effect = {
    deps: new Set(),
    execute() {
      for (const dep of e.deps) {
        dep.delete(e);
      }
      e.deps.clear();

      currentEffect = e;
      fn();
      currentEffect = null;
    },
  };

  e.execute();
}

export function computed<T>(fn: () => T) {
  const result = signal<T>(fn());

  effect(() => {
    result.set(fn());
  });

  return { get: result.get };
}

export function batch(fn: () => void) {
  isBatching = true;
  fn();
  isBatching = false;

  for (const pendingEffect of pendingEffects) {
    pendingEffect.execute();
  }
  pendingEffects.clear();
}
