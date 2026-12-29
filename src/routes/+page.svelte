<!--
  [INPUT]: 依赖 @/data 的首屏切片与全量懒加载器、@/data/categories 分类索引、@/ui/styles、@/utils/search 统一搜索核心与组件层视图，复用共享动效时序。
  [OUTPUT]: 对外提供静态预渲染首页，首屏零请求出图，支持按需拉取全量索引、统一相关度搜索（别名/品牌 ID/拼音/多词及核对与备注提示）、分类/排序/渐进加载与单实例下载弹窗
  [POS]: routes 层的核心首页，协调首屏极速渲染、O(1) 分页切片与全站唯一 DownloadSvg 弹窗实例
  [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
-->
<script lang="ts">
  import { enter, surface, layout, reducedMotion } from "@/ui/motion";
  import { onMount, onDestroy } from "svelte";
  import { browser } from "$app/environment";
  import { initialSvgs, totalSvgCount, loadAllSvgs } from "@/data";
  import { categories } from "@/data/categories";
  import type { iSVG } from "@/types/svg";
  import Icon from "@/ui/icon.svelte";
  import { buttonClass } from "@/ui/styles";
  import { searchCatalog } from "@/utils/search";

  import Navbar from "@/components/navbar.svelte";
  import HeroSection from "@/components/heroSection.svelte";
  import SponsorSection from "@/components/sponsorSection.svelte";
  import HomeSearch from "@/components/homeSearch.svelte";
  import HomeSidebar from "@/components/homeSidebar.svelte";
  import SvgCard from "@/components/svgCard.svelte";
  import DownloadSvg from "@/components/downloadSvg.svelte";
  import Footer from "@/components/footer.svelte";
  import EmptyState from "@/components/emptyState.svelte";

  const INITIAL_VISIBLE_COUNT = 20;
  const LOAD_BATCH_SIZE = 60;
  const GRID_COLUMNS = 5;

  const categoryMap: Record<string, string[]> = {
    全部: [],
    ...Object.fromEntries(categories.map((c) => [c.name, [c.slug]])),
  };

  let allSvgs: iSVG[] | null = null;
  let catalogLoadFailed = false;
  let searchTerm = "";
  let selectedCategory = "全部";
  let sortBy: "default" | "recent" = "recent";
  let visibleCount = INITIAL_VISIBLE_COUNT;
  let activeDownloadSvg: iSVG | null = null;
  let footerElement: HTMLElement;
  let footerOpacity = 1;
  let showScrollTop = false;
  let loadMoreSentinel: HTMLElement;
  let autoLoadObserver: IntersectionObserver | null = null;
  let footerObserver: IntersectionObserver | null = null;

  async function ensureCatalog() {
    if (allSvgs || !browser) return;
    try {
      catalogLoadFailed = false;
      allSvgs = await loadAllSvgs();
    } catch {
      catalogLoadFailed = true;
    }
  }

  function retryCatalog() {
    catalogLoadFailed = false;
    void ensureCatalog();
  }

  const sortByLatest = (list: iSVG[]) =>
    [...list].sort((a, b) => {
      if (a.addedAt && b.addedAt) return b.addedAt.localeCompare(a.addedAt);
      if (a.addedAt) return -1;
      if (b.addedAt) return 1;
      return (b.id ?? 0) - (a.id ?? 0);
    });

  function syncUrl() {
    if (!browser) return;
    const params = new URLSearchParams();
    if (searchTerm.trim()) params.set("search", searchTerm.trim());
    if (selectedCategory !== "全部") params.set("category", selectedCategory);
    if (sortBy === "default") params.set("sort", "default");
    const qs = params.toString();
    const next = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
    if (next !== window.location.pathname + window.location.search) {
      history.replaceState(history.state, "", next);
    }
  }

  // 分离「过滤+排序」与「分页切片」，滚动加载更多仅做 O(1) slice，不重排全量数据
  $: query = searchTerm.trim().toLowerCase();
  $: isSearching = query.length > 0;
  $: isDefaultInitialView = !allSvgs && !isSearching && selectedCategory === "全部" && sortBy === "recent";

  $: categoryScopedSvgs = (() => {
    const source = allSvgs ?? initialSvgs;
    const cats = categoryMap[selectedCategory] || [];
    return cats.length
      ? source.filter((svg) => {
          const svgCats = Array.isArray(svg.category) ? svg.category : [svg.category];
          return svgCats.some((c) => cats.includes(c));
        })
      : source;
  })();

  $: searchOutcome = isSearching ? searchCatalog(categoryScopedSvgs, searchTerm) : null;

  $: sortedSvgs = (() => {
    if (searchOutcome) return searchOutcome.results;
    if (isDefaultInitialView) return initialSvgs;
    return sortBy === "recent" ? sortByLatest(categoryScopedSvgs) : categoryScopedSvgs;
  })();

  $: totalCount = isDefaultInitialView ? totalSvgCount : sortedSvgs.length;
  $: visibleSvgs = (() => {
    const base = Math.min(visibleCount, sortedSvgs.length);
    const rem = base % GRID_COLUMNS;
    const adjusted = Math.min(base + (rem ? GRID_COLUMNS - rem : 0), sortedSvgs.length);
    return sortedSvgs.slice(0, adjusted);
  })();

  function getImageLoadPriority(i: number): "high" | "normal" | "low" {
    return i < GRID_COLUMNS ? "high" : i < GRID_COLUMNS * 2 ? "normal" : "low";
  }

  function handleSearch(e: CustomEvent<{ value: string }>) {
    searchTerm = e.detail.value;
    visibleCount = INITIAL_VISIBLE_COUNT;
    syncUrl();
    if (searchTerm.trim()) {
      void ensureCatalog();
      window.scrollTo({ top: 0, behavior: reducedMotion() ? "instant" : "smooth" });
    }
  }

  function handleCategorySelect(e: CustomEvent<{ category: string }>) {
    if (e.detail.category === selectedCategory) return;
    selectedCategory = e.detail.category;
    visibleCount = INITIAL_VISIBLE_COUNT;
    syncUrl();
    void ensureCatalog();
    requestAnimationFrame(() =>
      document.getElementById("results-header")?.scrollIntoView({ behavior: reducedMotion() ? "instant" : "smooth", block: "start" }),
    );
  }

  function toggleSort() {
    sortBy = sortBy === "recent" ? "default" : "recent";
    visibleCount = INITIAL_VISIBLE_COUNT;
    syncUrl();
    void ensureCatalog();
  }

  async function loadMore() {
    if (!allSvgs) await ensureCatalog();
    visibleCount = Math.min(visibleCount + LOAD_BATCH_SIZE, totalCount);
  }

  function sentinelBind(node: HTMLElement) {
    loadMoreSentinel = node;
    autoLoadObserver?.disconnect();
    autoLoadObserver = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && totalCount > visibleSvgs.length) loadMore();
      },
      { rootMargin: "300px" },
    );
    autoLoadObserver.observe(loadMoreSentinel);
    return {
      destroy() {
        autoLoadObserver?.disconnect();
      },
    };
  }

  function applyUrlParams() {
    const params = new URLSearchParams(window.location.search);
    const s = params.get("search") || "";
    const c = params.get("category") || "全部";
    const nextSort: "default" | "recent" = params.get("sort") === "default" ? "default" : "recent";
    if (s || c !== "全部" || nextSort === "default") ensureCatalog();
    
    searchTerm = s;
    selectedCategory = c;
    sortBy = nextSort;
    visibleCount = INITIAL_VISIBLE_COUNT;
  }

  const handleScroll = () => (showScrollTop = window.scrollY > 500);

  onMount(() => {
    applyUrlParams();
    window.addEventListener("popstate", applyUrlParams);
    window.addEventListener("scroll", handleScroll, { passive: true });

    // 空闲时静默预取完整索引，首次滚动/搜索几乎零等待
    const prefetch = () => ensureCatalog();
    if ("requestIdleCallback" in window) requestIdleCallback(prefetch, { timeout: 1500 });
    else setTimeout(prefetch, 400);

    if (footerElement) {
      footerObserver = new IntersectionObserver(
        (entries) => {
          footerOpacity = isSearching ? 1 : Math.max(0, 1 - entries[0].intersectionRatio * 1.5);
        },
        { threshold: Array.from({ length: 11 }, (_, i) => i / 10) },
      );
      footerObserver.observe(footerElement);
    }
  });

  onDestroy(() => {
    autoLoadObserver?.disconnect();
    footerObserver?.disconnect();
    if (!browser) return;
    window.removeEventListener("popstate", applyUrlParams);
    window.removeEventListener("scroll", handleScroll);
  });
</script>

<svelte:head>
  <title>SVGLOGO - 专注收录国内矢量 LOGO</title>
  <meta name="description" content="免费下载矢量 LOGO 素材，专注收录国内矢量 LOGO，为设计师提供高质量的品牌标识资源。" />
</svelte:head>

<Navbar currentPath="/" />
<HeroSection />
<SponsorSection />

<div class="w-full bg-[#FAFAFA] dark:bg-neutral-900">
  <div class="mx-auto max-w-[1280px] px-7">
    <div class="h-px bg-neutral-800/10 dark:bg-neutral-200/10"></div>
  </div>
</div>

<div class="min-h-screen w-full bg-[#FAFAFA] pb-24 dark:bg-neutral-900">
  <div class="mx-auto max-w-[1280px] px-7 py-3">
    <div class="flex gap-6">
      <HomeSidebar bind:selectedCategory on:select={handleCategorySelect} />

      <div class="min-w-0 flex-1 pb-4">
        <div
          id="results-header"
          class="sticky top-16 z-10 mb-4 flex items-center justify-between bg-[#FAFAFA] py-2 dark:bg-neutral-900 md:top-20"
        >
          <p class="text-sm font-medium text-neutral-800 dark:text-neutral-300">
            {#if searchTerm}
              搜索 "{searchTerm}" 找到 {totalCount} 个结果
            {:else if selectedCategory !== "全部"}
              {selectedCategory} · {totalCount} 个标志
            {:else}
              共 {totalCount} 个矢量标志
            {/if}
          </p>
          {#if isSearching}
            <span class="inline-flex items-center gap-1.5 px-2 text-xs text-neutral-500 dark:text-neutral-400" aria-label="当前按相关度排序">
              相关度优先
            </span>
          {:else}
            <button
              type="button"
              on:click={toggleSort}
              class={buttonClass("ghost", "sm")}
              aria-label={sortBy === "recent" ? "切换为默认排序" : "切换为最近更新"}
            >
              <span class="inline-flex items-center gap-1.5">
              <Icon name={sortBy === "recent" ? "sort-desc" : "sort-asc"} size={16} strokeWidth={2} class="text-neutral-400 dark:text-neutral-500" />
              <span>{sortBy === "recent" ? "最近更新" : "默认排序"}</span>
              </span>
            </button>
          {/if}
        </div>

        {#if isSearching && (catalogLoadFailed || searchOutcome?.notice || (searchOutcome && searchOutcome.notes.length > 0))}
          <div class="mb-4 space-y-2" role="status" aria-live="polite">
            {#if catalogLoadFailed}
              <div class="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-200">
                <span>全量索引暂时加载失败，当前仅基于首屏 {initialSvgs.length} 条结果，不代表完整收录。</span>
                <button type="button" class="font-medium underline underline-offset-2" on:click={retryCatalog}>重试加载</button>
              </div>
            {/if}
            {#if searchOutcome?.notice}
              <p class="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-200">
                {searchOutcome.notice}
              </p>
            {/if}
            {#if searchOutcome && searchOutcome.notes.length > 0}
              {#each searchOutcome.notes as note}
                <p class="rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs leading-relaxed text-neutral-700 dark:border-neutral-800 dark:bg-neutral-800/50 dark:text-neutral-300">
                  备注：{note}
                </p>
              {/each}
            {/if}
          </div>
        {/if}

        <div use:layout={"list"} class="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
          {#each visibleSvgs as svg, i (svg.id ?? svg.title)}
            <div class="min-w-0" use:surface={{ kind: "list", index: i }} transition:enter|local={{ kind: "list", index: i % GRID_COLUMNS }}>
            <SvgCard
              svgInfo={svg}
              imageLoadPriority={getImageLoadPriority(i)}
              showGroup={selectedCategory === "全部" && isSearching}
              on:download={(e) => (activeDownloadSvg = e.detail)}
            />
            </div>
          {/each}
        </div>

        {#if visibleSvgs.length === 0}
          <div use:surface={{ kind: "page" }} transition:enter|local={{ kind: "page" }}><EmptyState {searchTerm} /></div>
        {/if}

        {#if totalCount > visibleSvgs.length}
          <div use:surface={{ kind: "list" }} transition:enter|local={{ kind: "list", height: true }} class="mt-8 flex items-center justify-center">
            <button
              type="button"
              on:click={loadMore}
              class={buttonClass("surface", "md", "px-5")}
            >
              <span>加载更多</span>
              <span class="text-neutral-400 dark:text-neutral-500">（还剩 {totalCount - visibleSvgs.length}）</span>
            </button>
          </div>
          <div use:sentinelBind class="mt-4 h-1" aria-hidden="true" />
        {:else if visibleSvgs.length > 0}
          <div class="mt-8 flex items-center justify-center text-sm text-neutral-400 dark:text-neutral-500">
            已显示全部 {totalCount} 个标志
          </div>
        {/if}
      </div>
    </div>
  </div>
</div>

{#if showScrollTop}
  <button
    type="button"
    on:click={() => window.scrollTo({ top: 0, behavior: reducedMotion() ? "instant" : "smooth" })}
    class={buttonClass("surface", "icon-md", "fixed bottom-24 right-6 z-40 transition-transform duration-200 hover:scale-105 active:scale-95 md:bottom-8 md:right-8")}
    use:surface={{ kind: "tooltip", direction: "up" }}
    transition:enter|local={{ kind: "tooltip", direction: "up" }}
    aria-label="回到顶部"
  >
    <Icon name="arrow-up" size={20} class="text-neutral-600 dark:text-neutral-300" />
  </button>
{/if}

<DownloadSvg svgInfo={activeDownloadSvg} on:close={() => (activeDownloadSvg = null)} />
<HomeSearch bind:searchTerm opacity={footerOpacity} on:search={handleSearch} />
<Footer bind:element={footerElement} />
