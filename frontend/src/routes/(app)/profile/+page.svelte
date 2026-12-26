<script lang="ts">
  import { invalidate } from '$app/navigation';
  import ProfileForm from '#lib/features/profile/profile-form.svelte';
  import PageHeader from '#lib/shared/ui/page-header/page-header.svelte';
  import type { PageProps } from './$types';

  let { data }: PageProps = $props();
</script>

<PageHeader title="Profile" />
<ProfileForm user={data.user} onsaved={() => invalidate('app:user')} />
