<!--
  [INPUT]: 依赖共享 motion tokens、曲线采样及现有按钮样式。
  [OUTPUT]: 开发环境实时调参、慢放、回放、复位与 token 复制面板。
  [POS]: 根布局的开发工具，回放由现有组件登记的可见界面。
  [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
-->
<script lang="ts">
  import { onMount } from "svelte";
  import { bezier, motionCurve, motionDefaults, motionRate, motionTokens, replay, trackSurface, type MotionKind } from "./motion";
  import { buttonClass, segmentActiveClass } from "./styles";

  type Row = { key: string; label: string; min: number; max: number; step: number; unit: string };
  const row = (key: string, label: string, min: number, max: number, step: number, unit = ""): Row =>
    ({ key, label, min, max, step, unit });
  const offset = (max = 32) => row("offset", "位移", 0, max, 1, "px");
  const squash = row("squash", "起始压缩", .5, 1, .01);
  const bounce = row("bounce", "回弹", 1, 2.2, .01);
  const standard = [row("duration", "时长", 60, 650, 5, "ms"), offset(), row("stagger", "错峰", 0, 120, 1, "ms")];
  const speed = row("speed", "时长系数", .5, 2, .05, "×");
  const tabs: { kind: MotionKind; label: string; rows: Row[] }[] = [
    { kind: "menu", label: "菜单", rows: [squash, offset(24), bounce] },
    { kind: "panel", label: "弹窗", rows: [row("scale", "起始缩放", .6, 1, .01), row("ratio", "阻尼比", .35, 1, .01)] },
    { kind: "toolbar", label: "工具栏", rows: [row("lag", "按钮延迟", 0, 120, 1, "ms"), row("slide", "内部位移", 0, 40, 1, "px")] },
    { kind: "tooltip", label: "轻提示", rows: standard },
    { kind: "accordion", label: "展开", rows: standard },
    { kind: "list", label: "列表", rows: standard },
    { kind: "toast", label: "通知", rows: standard },
    { kind: "page", label: "页面／替换", rows: standard },
  ];

  let current = tabs[0];
  let host: HTMLElement;
  let open = false;
  let message = "";
  let replayTimer: ReturnType<typeof setTimeout>;
  let modal: HTMLDialogElement | null;

  onMount(() => {
    const anchor = document.createComment("motion-tuner");
    host.before(anchor);
    const position = () => {
      const next = document.querySelector<HTMLDialogElement>("dialog[data-motion-modal][open]");
      if (next === modal) return;
      modal = next;
      if (modal) modal.appendChild(host);
      else anchor.after(host);
    };
    const observer = new MutationObserver(position);
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["open", "data-motion-modal"] });
    position();
    return () => { observer.disconnect(); clearTimeout(replayTimer); anchor.after(host); anchor.remove(); };
  });

  $: values = $motionTokens[current.kind] as Record<string, number>;
  $: defaults = motionDefaults[current.kind] as Record<string, number>;
  $: changed = Object.keys(values).some((key) => values[key] !== defaults[key]);
  $: points = motionCurve(current.kind, $motionTokens[current.kind]);
  $: maximum = Math.max(...points);
  $: peak = points.indexOf(maximum);
  $: peakMs = Math.round(peak / (points.length - 1) * values.duration * values.speed / $motionRate);
  $: chartMax = Math.max(1.16, maximum + .08);
  $: line = points.map((v, i) => `${(i * 240 / (points.length - 1)).toFixed(2)},${(81 - v / chartMax * 74).toFixed(2)}`).join(" ");

  function update(key: string, next: number, min: number, max: number) {
    if (!Number.isFinite(next)) return;
    motionTokens.update((all) => ({ ...all, [current.kind]: { ...all[current.kind], [key]: Math.max(min, Math.min(max, next)) } }));
  }

  function runReplay() {
    if (replay(current.kind)) { message = ""; return; }
    if (current.kind === "toast") {
      void import("@/utils/toast").then(({ toast }) => toast.message("动效回放"));
      return;
    }
    message = "请先打开对应界面。";
  }

  function queueReplay() {
    clearTimeout(replayTimer);
    replayTimer = setTimeout(runReplay, 75);
  }

  function reset() {
    motionTokens.update((all) => ({ ...all, [current.kind]: { ...motionDefaults[current.kind] } }));
    runReplay();
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(`${current.kind}: ${JSON.stringify(values, null, 2)},`);
      message = "已复制参数";
    } catch { message = "复制失败"; }
  }

  function bouncePeak(y1: number) {
    return Math.max(...Array.from({ length: 201 }, (_, i) => bezier(i / 200, .2, y1, .35, 1))) - 1;
  }
</script>

<svelte:window on:pointerdown={trackSurface} on:focusin={trackSurface} />
<aside data-motion-tuner bind:this={host} class="motion-tuner fixed bottom-4 left-4 z-[110] max-w-[calc(100vw-2rem)] text-neutral-900 dark:text-white" aria-label="动效调参">
  <button type="button" class={buttonClass("surface", "sm")} aria-expanded={open} on:click={() => (open = !open)}>动效调参</button>
  {#if open}
    <div class="motion-tuner-panel mt-2 w-[355px] max-w-[calc(100vw-2rem)] overflow-auto rounded-xl border border-neutral-300 bg-[#FAFAFA] p-3 shadow-lg dark:border-neutral-700 dark:bg-neutral-900">
      <div class="relative grid grid-cols-4 gap-1 rounded-lg bg-neutral-200/60 p-1 dark:bg-neutral-800" aria-label="动效类型">
        <span aria-hidden="true" class={`motion-knob pointer-events-none absolute ${segmentActiveClass}`}
          style:left={`calc(.25rem + (100% - .5rem) * ${tabs.indexOf(current) % 4} / 4)`}
          style:top={`calc(.25rem + ${Math.floor(tabs.indexOf(current) / 4)} * 1.75rem)`}></span>
        {#each tabs as tab}
          <button type="button" aria-pressed={tab === current} class="relative h-6 rounded text-xs" on:click={() => {current = tab; message = "";}}>{tab.label}</button>
        {/each}
      </div>

      <div class="my-2 flex flex-wrap items-center gap-1">
        <div class="inline-flex rounded-lg border border-neutral-300 dark:border-neutral-700" aria-label="回放速度">
          {#each [1, .25] as rate}
            <button type="button" class={buttonClass("ghost", "sm", $motionRate === rate ? segmentActiveClass : "")}
              aria-pressed={$motionRate === rate} on:click={() => motionRate.set(rate)}>{rate}×</button>
          {/each}
        </div>
        <button type="button" class={buttonClass("surface", "sm")} on:click={runReplay}>回放</button>
        {#if changed}<button type="button" class={buttonClass("ghost", "sm")} on:click={reset}>复位</button>{/if}
        <button type="button" class={buttonClass("ghost", "sm", "ml-auto")} on:click={copy}>复制</button>
      </div>

      {#each [...current.rows, speed] as control (control.key)}
        <div class="grid grid-cols-[4rem_minmax(0,1fr)_4.8rem] items-center gap-2 py-1 text-xs">
          <label for={`motion-${control.key}`}>{control.label}</label>
          <div class="relative flex items-center">
            <input id={`motion-${control.key}`} type="range" min={control.min} max={control.max} step={control.step}
              value={values[control.key]} style:--fill={`${(values[control.key] - control.min) / (control.max - control.min) * 100}%`}
              on:input={(e) => { update(control.key, e.currentTarget.valueAsNumber, control.min, control.max); queueReplay(); }}
              on:change={queueReplay} />
            <span aria-hidden="true" class="motion-default pointer-events-none absolute"
              style:left={`${(defaults[control.key] - control.min) / (control.max - control.min) * 100}%`}></span>
          </div>
          {#if control.key === "bounce"}
            <output for={`motion-${control.key}`} class="rounded border border-neutral-300 px-1 py-1 text-center tabular-nums dark:border-neutral-700">+{(bouncePeak(values.bounce) * 100).toFixed(1)}%</output>
          {:else}
            <label class="flex items-center gap-1 rounded border border-neutral-300 px-1 dark:border-neutral-700">
              <input type="number" aria-label={`${control.label}数值`} min={control.min} max={control.max} step={control.step}
                value={values[control.key]} class="w-full bg-transparent py-1 tabular-nums"
                on:change={(e) => { update(control.key, e.currentTarget.valueAsNumber, control.min, control.max); queueReplay(); }} />
              <span>{control.unit}</span>
            </label>
          {/if}
        </div>
      {/each}
      <svg viewBox="0 0 240 86" class="mt-2 w-full text-green-700 dark:text-green-400" role="img" aria-label="当前动效时间曲线">
        <path d={`M0 ${81 - 74 / chartMax}H240 M0 81H240`} fill="none" stroke="currentColor" stroke-opacity=".27"/>
        <polyline points={line} fill="none" stroke="currentColor" stroke-width="1.5" />
        <circle cx={peak * 240 / (points.length - 1)} cy={81 - maximum / chartMax * 74} r="2.5" fill="currentColor" />
      </svg>
      <p class="text-xs text-neutral-600 dark:text-neutral-400">峰值 {((maximum - 1) * 100).toFixed(1)}% · {peakMs} ms</p>
      {#if message}<p class="mt-1 text-xs" role="status">{message}</p>{/if}
    </div>
  {/if}
</aside>

<style>
  .motion-tuner-panel { max-height: calc(100dvh - 6rem); }
  .motion-knob { width: calc((100% - .5rem) / 4); height: 1.5rem; transition: left .18s ease-out, top .18s ease-out; }
  input[type="range"] { appearance: none; width: 100%; height: 8px; border: 1px solid currentColor; border-radius: 2px; background: linear-gradient(90deg, #06b30c var(--fill), transparent var(--fill)); }
  input[type="range"]::-webkit-slider-thumb { appearance: none; width: 6px; height: 15px; border: 1px solid currentColor; border-radius: 2px; background: currentColor; }
  input[type="range"]::-moz-range-thumb { width: 6px; height: 15px; border: 1px solid currentColor; border-radius: 2px; background: currentColor; }
  .motion-default { width: 1px; height: 5px; background: currentColor; top: -6px; }
</style>
