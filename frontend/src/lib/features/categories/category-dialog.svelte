<!-- Creates a category, or changes the one passed in. -->
<script lang="ts">
  import type { Schemas } from '@billerizer/api-client';
  import { untrack } from 'svelte';
  import { toast } from 'svelte-sonner';
  import { ApiError } from '#lib/shared/api/result.ts';
  import { errorMessage } from '#lib/shared/api/error-message.ts';
  import { CATEGORY_COLORS } from '#lib/shared/category-colors.ts';
  import { Button } from '#lib/shared/ui/button/index.ts';
  import { Input } from '#lib/shared/ui/input/index.ts';
  import { Label } from '#lib/shared/ui/label/index.ts';
  import Modal from '#lib/shared/ui/modal/modal.svelte';
  import { createCategory, updateCategory } from './api.ts';

  interface Props {
    category?: Schemas['CategoryResponse'];
    onsaved: () => Promise<void>;
    onclose: () => void;
  }

  let { category, onsaved, onclose }: Props = $props();

  const colors = Object.keys(CATEGORY_COLORS) as Schemas['CategoryResponse']['color'][];

  let name = $state(untrack(() => category?.name ?? ''));
  let color = $state(untrack(() => category?.color ?? 'violet'));
  let problem = $state<string | null>(null);
  let isSaving = $state(false);

  async function save(event: SubmitEvent) {
    event.preventDefault();
    problem = name.trim() ? null : 'Enter a name.';
    if (problem) return;

    isSaving = true;
    try {
      const body = { name: name.trim(), color };
      if (category) await updateCategory(category.id, body);
      else await createCategory(body);
      await onsaved();
      toast.success('Category saved');
      onclose();
    } catch (error) {
      const isTaken = error instanceof ApiError && error.status === 409;
      problem = isTaken
        ? 'You already have a category with this name.'
        : errorMessage(error, 'Could not save the category');
      isSaving = false;
    }
  }
</script>

<Modal title={category ? 'Edit category' : 'New category'} {onclose}>
  <form class="flex flex-col gap-4" onsubmit={save}>
    <div class="flex flex-col gap-1.5">
      <Label for="category-name">Name</Label>
      <Input id="category-name" bind:value={name} maxlength={50} autocomplete="off" />
    </div>

    <fieldset class="flex flex-col gap-2">
      <legend class="mb-2 text-sm font-medium">Color</legend>
      <div class="flex flex-wrap gap-2">
        {#each colors as option (option)}
          <label title={option}>
            <input type="radio" class="peer sr-only" bind:group={color} value={option} />
            <span
              class={[
                'ring-offset-card peer-checked:ring-foreground peer-focus-visible:outline-ring block size-7 cursor-pointer rounded-full ring-offset-2 peer-checked:ring-2 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4',
                CATEGORY_COLORS[option],
              ]}
            ></span>
            <span class="sr-only">{option}</span>
          </label>
        {/each}
      </div>
    </fieldset>

    {#if problem}
      <p role="alert" class="text-destructive text-sm">{problem}</p>
    {/if}
    <div class="flex justify-end gap-2">
      <Button variant="ghost" onclick={onclose}>Cancel</Button>
      <Button type="submit" disabled={isSaving}>Save</Button>
    </div>
  </form>
</Modal>
