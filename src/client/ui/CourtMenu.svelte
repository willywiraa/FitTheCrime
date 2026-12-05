<script lang="ts">
  import MenuIcon from '@lucide/svelte/icons/menu';
  import X from '@lucide/svelte/icons/x';
  import { court } from './court.svelte';

  // The menu: sound, text size, and how to play. A modal dialog, so Escape closes it and focus stays inside.

  /** Fixed sizes: each button previews its size without growing with the setting itself. */
  const SIZES = [
    { name: 'Normal', size: '15px' },
    { name: 'Large', size: '17.5px' },
    { name: 'Larger', size: '20px' },
  ] as const;

  const id = $props.id();
  let dialog = $state<HTMLDialogElement>();

  function open(): void {
    if (!dialog || dialog.open) return;
    dialog.showModal();
    court.menuOpen = true;
  }

  function close(): void {
    dialog?.close();
  }

  /** A click on the dimmed backdrop lands on the dialog itself, outside the sheet. */
  function onDialogClick(event: MouseEvent): void {
    if (event.target === dialog) close();
  }
</script>

<button type="button" class="menu-button" aria-label="Menu" aria-haspopup="dialog" onclick={open}>
  <MenuIcon size={22} strokeWidth={2.5} aria-hidden="true" />
</button>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
<dialog bind:this={dialog} aria-labelledby="{id}-title" onclose={() => (court.menuOpen = false)} onclick={onDialogClick}>
  <div class="sheet">
    <header class="top">
      <h2 id="{id}-title">Court menu</h2>
      <button type="button" class="close" aria-label="Close menu" onclick={close}>
        <X size={22} strokeWidth={2.5} aria-hidden="true" />
      </button>
    </header>

    <div class="setting">
      <h3 id="{id}-sound">Sound</h3>
      <div class="choices" role="group" aria-labelledby="{id}-sound">
        <button type="button" class="btn" aria-pressed={court.settings.sound} onclick={() => court.setSound(true)}>On</button>
        <button type="button" class="btn" aria-pressed={!court.settings.sound} onclick={() => court.setSound(false)}>Off</button>
      </div>
    </div>

    <div class="setting">
      <h3 id="{id}-music">Music</h3>
      <div class="choices" role="group" aria-labelledby="{id}-music">
        <button
          type="button"
          class="btn"
          disabled={!court.settings.sound}
          aria-pressed={court.settings.sound && court.settings.music}
          onclick={() => court.setMusic(true)}>On</button
        >
        <button
          type="button"
          class="btn"
          disabled={!court.settings.sound}
          aria-pressed={!court.settings.sound || !court.settings.music}
          onclick={() => court.setMusic(false)}>Off</button
        >
      </div>
    </div>

    <div class="setting">
      <h3 id="{id}-size">Text size</h3>
      <div class="choices" role="group" aria-labelledby="{id}-size">
        {#each SIZES as choice, i (choice.name)}
          <button
            type="button"
            class="btn"
            style:font-size={choice.size}
            aria-pressed={court.settings.textSize === i}
            onclick={() => court.setTextSize(i as 0 | 1 | 2)}>{choice.name}</button
          >
        {/each}
      </div>
    </div>

    <section class="how" aria-labelledby="{id}-how">
      <h3 id="{id}-how">How to play</h3>
      <ol>
        <li>Read the case and tap the evidence tags to look closer.</li>
        <li>Pick one punishment card, then press <b>Sentence</b>.</li>
        <li>Watch it play out, then see how Reddit ruled.</li>
      </ol>
      <p>Three new cases every day at 00:00 UTC, the same for every judge. Judge all three to keep your streak.</p>
      <p class="keys">
        <span class="key-hint">1</span>–<span class="key-hint">3</span> evidence ·
        <span class="key-hint">Q</span><span class="key-hint">W</span><span class="key-hint">E</span><span class="key-hint">R</span>
        cards · <span class="key-hint">Enter</span> sentence · <span class="key-hint">Space</span> skip
      </p>
      <p class="credit">Music: “Deliberate Thought” by Kevin MacLeod (incompetech.com), CC BY 4.0</p>
    </section>

    {#if court.replaying}
      <button type="button" class="btn done" onclick={() => (court.endReplay(), close())}>End replay</button>
    {/if}
    <button type="button" class="btn primary done" onclick={close}>Back to court</button>
  </div>
</dialog>

<style>
  .menu-button,
  .close {
    display: grid;
    place-items: center;
    /* px, not rem: a full-size touch target that doesn't grow with the text setting and crowd the bar. */
    width: 44px;
    height: 44px;
    padding: 0;
    border: var(--line);
    border-radius: 12px;
    background: var(--paper);
    box-shadow: var(--shadow-small);
    transition:
      transform 0.12s ease,
      box-shadow 0.12s ease;
  }

  .menu-button:hover,
  .close:hover {
    transform: translate(-1px, -1px);
    box-shadow: 3px 3px 0 var(--ink);
  }

  .menu-button:active,
  .close:active {
    transform: translate(2px, 2px);
    box-shadow: 0 0 0 var(--ink);
  }

  dialog {
    width: min(26rem, calc(100% - 1.5rem));
    max-height: calc(100dvh - 1.5rem);
    padding: 0;
    border: var(--line);
    border-radius: 16px;
    background: var(--paper);
    color: var(--ink);
    box-shadow: var(--shadow);
    overflow: auto;
  }

  dialog[open] {
    animation: drop 0.18s ease-out;
  }

  dialog::backdrop {
    background: rgb(31 42 68 / 0.5);
  }

  .sheet {
    display: flex;
    flex-direction: column;
    gap: 1rem;
    padding: 1rem 1.1rem 1.2rem;
    text-align: left;
  }

  .top {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  h2 {
    margin: 0;
    font-family: var(--serif);
    font-size: 1.7rem;
    font-weight: 600;
    line-height: 1;
  }

  h3 {
    margin: 0 0 0.4rem;
    font-size: 0.95rem;
    font-weight: 800;
  }

  .choices {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }

  .choices {
    max-width: 20rem;
  }

  /* The options share one row, even on a phone with the largest text. */
  .choices .btn {
    flex: 1 1 0;
    min-width: 0;
    min-height: 2.75rem;
    padding: 0.35rem 0.4rem;
  }

  .how {
    padding-top: 0.9rem;
    border-top: 2px dashed rgb(31 42 68 / 0.25);
  }

  .how ol {
    margin: 0;
    padding-left: 1.3rem;
  }

  .how li + li {
    margin-top: 0.25rem;
  }

  .how p {
    margin: 0.6rem 0 0;
  }

  .keys {
    font-size: 0.85rem;
    color: var(--ink-soft);
  }

  .credit {
    font-size: 0.75rem;
    color: var(--ink-soft);
  }

  .keys .key-hint {
    margin: 0 0.1rem;
    font-size: 0.7rem;
    opacity: 1;
  }

  @media (hover: none) {
    .keys {
      display: none;
    }
  }

  .done {
    align-self: center;
    min-height: 2.75rem;
  }

  @keyframes drop {
    from {
      opacity: 0;
      transform: translateY(-8px);
    }
  }
</style>
