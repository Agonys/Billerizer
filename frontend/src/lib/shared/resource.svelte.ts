/**
 * Data a component loads for itself. It loads again when something `load` reads before its first
 * `await` changes, and keeps the old data on screen until the new one is there.
 * Call it while the component is set up.
 */
export function createResource<T>(load: () => Promise<T>) {
  let data = $state.raw<T>();
  let isLoading = $state(true);
  let hasError = $state(false);
  // Retrying puts a new function here, so that the effect runs again.
  let run = $state.raw(() => load());

  $effect(() => {
    // A newer request makes the answer of this one worthless.
    let isStale = false;
    const request = run();
    isLoading = true;
    hasError = false;

    async function receive() {
      try {
        const result = await request;
        if (!isStale) data = result;
      } catch {
        if (!isStale) hasError = true;
      }
      if (!isStale) isLoading = false;
    }
    void receive();

    return () => {
      isStale = true;
    };
  });

  return {
    get data() {
      return data;
    },
    get isLoading() {
      return isLoading;
    },
    get hasError() {
      return hasError;
    },
    retry() {
      run = () => load();
    },
  };
}
