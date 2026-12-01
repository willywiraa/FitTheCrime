<script lang="ts">
  import type { Pictures } from '@shared/court/types';
  import CityTally from './CityTally.svelte';
  import CourtMenu from './CourtMenu.svelte';
  import CrowdMeter from './CrowdMeter.svelte';

  let { caseNumber, total, crowd, built }: { caseNumber: number; total: number; crowd: number; built: Pictures[] } = $props();
</script>

<header class="bar">
  <span class="case">Case <b>{caseNumber}</b>/{total}</span>
  <CrowdMeter {crowd} />
  <CityTally {built} />
  <span class="end"><CourtMenu /></span>
</header>

<style>
  .bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.6rem 1.25rem;
    padding: 0.55rem 0.9rem;
    border: var(--line);
    border-radius: 14px;
    background: var(--paper);
    box-shadow: var(--shadow-small);
  }

  .case {
    font-weight: 700;
  }

  .case b {
    font-size: 1.15rem;
  }

  .end {
    margin-left: auto;
  }

  @media (max-width: 560px) {
    .bar {
      gap: 0.4rem 0.8rem;
      padding: 0.35rem 0.6rem;
      font-size: 0.9rem;
    }
  }

  /* Small phones: closer together, so the menu button stays on the same row. */
  @media (max-width: 420px) {
    .bar {
      gap: 0.4rem 0.5rem;
    }
  }
</style>
