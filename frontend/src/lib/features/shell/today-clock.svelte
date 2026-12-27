<!-- The day and the time where the user is. -->
<script lang="ts">
  const weekday = new Intl.DateTimeFormat(undefined, { weekday: 'long' });
  const day = new Intl.DateTimeFormat(undefined, { month: 'long', day: 'numeric' });
  const time = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });

  let now = $state(new Date());

  $effect(() => {
    // Often enough that the shown minute is never far behind.
    const timer = setInterval(() => (now = new Date()), 5000);
    return () => clearInterval(timer);
  });
</script>

<p class="text-sm">
  <span class="text-muted-foreground block">{weekday.format(now)},</span>
  <span class="font-semibold">{day.format(now)}, {time.format(now)}</span>
</p>
