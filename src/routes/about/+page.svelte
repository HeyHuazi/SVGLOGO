<!--
  [INPUT]: 依赖 @/data/changelog 的更新日志、@/ui/styles 的按钮配方、@/components 的 Navbar/Footer 与 $app/navigation 的 afterNavigate，复用共享动效时序。
  [OUTPUT]: 对外提供静态预渲染的关于页、随机错峰淡入淡出的网格背景与更新日志，零第三方 iframe 与 mdsvex 依赖
  [POS]: routes/about 的静态内容页
  [PROTOCOL]: 变更时更新此头部，然后检查 CLAUDE.md
-->
<script lang="ts">
  import { visibleList } from "@/ui/motion";
  import { changelogEntries } from "@/data/changelog";
  import { buttonClass } from "@/ui/styles";
  import Navbar from "@/components/navbar.svelte";
  import Footer from "@/components/footer.svelte";
  import { afterNavigate } from "$app/navigation";
  import { tick } from "svelte";
  import { browser } from "$app/environment";

  const scrollToHash = () => {
    const hash = decodeURIComponent(window.location.hash.slice(1));
    if (!hash) return;
    const el = document.getElementById(hash);
    if (!el) return;
    const offset = (window.innerWidth >= 768 ? 80 : 64) + 16;
    window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - offset, behavior: "smooth" });
  };

  afterNavigate(async () => {
    if (!browser) return;
    await tick();
    scrollToHash();
    setTimeout(scrollToHash, 200);
  });

  const typeLabels = { add: "✨ 增加图标", fix: "🐞 修复", announce: "📢 公告", remove: "➖ 删除" } as const;
</script>

<svelte:head>
  <title>关于本站-SVGLOGO</title>
  <meta property="og:type" content="article" />
  <meta property="og:title" content="关于本站" />
  <meta property="og:description" content="专注收录国内矢量 LOGO" />
</svelte:head>

<Navbar currentPath="/about" />

<section class="bg-white bg-[url('/images/hero-pattern_light.svg')] dark:bg-neutral-900 dark:bg-[url('/images/hero-pattern_dark.svg')] motion-reduce:bg-[url('/images/hero-pattern_light.svg#still')] dark:motion-reduce:bg-[url('/images/hero-pattern_dark.svg#still')]">
  <div class="relative z-10 mx-auto max-w-screen-xl px-4 py-8 text-center lg:py-20">
    <h1 class="mb-4 text-4xl font-bold leading-none tracking-tight text-neutral-900 dark:text-white md:text-5xl lg:text-6xl">
      关于本站
    </h1>
    <p class="text-lg font-normal text-gray-500 dark:text-gray-200 sm:px-16 lg:px-48 lg:text-xl">
      SVGLOGO 将专注于收录国内矢量 LOGO
    </p>
  </div>
</section>

<article class="mx-auto max-w-3xl space-y-8 px-4 py-10 text-base leading-7 text-neutral-700 dark:text-neutral-300">
  <section class="space-y-3">
    <h2 class="text-2xl font-medium text-neutral-900 dark:text-white">关于</h2>
    <p>
      本站将专注收录国内矢量 LOGO 素材，目前包含国内社媒、大学校徽、气象预警及工具产品等。正持续收录中……
      欢迎 <a class="text-[#06B30C] underline underline-offset-4" href="https://tally.so/r/3qOv78" target="_blank" rel="noopener noreferrer">提交or反馈</a> 你想要的 LOGO。
      你可以在 <a class="text-[#06B30C] underline underline-offset-4" href="https://svgl.app/" target="_blank" rel="noopener noreferrer">svgl</a> 找到国外热门矢量 LOGO，本站也基于此开源项目开发。
    </p>
  </section>

  <section class="space-y-4">
    <h2 class="text-2xl font-medium text-neutral-900 dark:text-white">支持我</h2>
    <p>
      👋 嗨！我是 <strong class="font-semibold text-neutral-900 dark:text-white">Huazi</strong> 如果这个项目对你有帮助，欢迎通过
      <a class="text-[#06B30C] underline underline-offset-4" href="https://afdian.com/a/heyhuazi" target="_blank" rel="noopener noreferrer">爱发电</a>支持我持续更新！
    </p>
    <div class="flex flex-col justify-between gap-4 rounded-2xl border border-neutral-200/80 bg-[#FAFAFA] p-5 dark:border-neutral-800 dark:bg-neutral-800/60 sm:flex-row sm:items-center">
      <div class="flex items-center gap-3.5">
        <img
          src="/images/huazi.jpg"
          alt="Huazi"
          width="44"
          height="44"
          loading="lazy"
          class="h-11 w-11 shrink-0 rounded-full object-cover ring-1 ring-black/10 dark:ring-white/10"
        />
        <div class="min-w-0">
          <p class="text-sm font-semibold text-neutral-900 dark:text-white">在爱发电赞助 SVGLOGO</p>
          <p class="text-xs text-neutral-500 dark:text-neutral-400">支持国内矢量 LOGO 持续收录、审核与服务器维护</p>
        </div>
      </div>
      <a
        href="https://afdian.com/a/heyhuazi"
        target="_blank"
        rel="noopener noreferrer"
        class={buttonClass("primary", "sm", "shrink-0 self-start sm:self-auto")}
      >
        前往爱发电赞助
      </a>
    </div>
  </section>

  <section class="space-y-3">
    <h2 class="text-2xl font-medium text-neutral-900 dark:text-white">版权</h2>
    <p>
      本网站展示的矢量图形均为网络搜集、整理，仅供学习参考，不保证其权威性、准确性。其版权均严格归属于各自对应公司机构。严禁未经授权的复制、修改、传播或商业使用。本网站无法对用户使用LOGO后的具体行为及其法律后果承担责任。
    </p>
  </section>

  <section class="space-y-2">
    <h2 class="text-2xl font-medium text-neutral-900 dark:text-white">感谢以下朋友和开源项目</h2>
    <p>感谢 <strong class="font-semibold text-neutral-900 dark:text-white">@猫柚 @小柒</strong> 教我如何部署项目</p>
    <p>本站基于开源项目 <a class="text-[#06B30C] underline underline-offset-4" href="https://github.com/pheralb/svgl" target="_blank" rel="noopener noreferrer">svgl</a> 开发制作</p>
    <p><a class="text-[#06B30C] underline underline-offset-4" href="https://www.figma.com/community/file/916515339708288305" target="_blank" rel="noopener noreferrer">中国大学矢量校徽合集</a> @普鲁文</p>
    <p><a class="text-[#06B30C] underline underline-offset-4" href="https://www.figma.com/community/file/1133299341246601360" target="_blank" rel="noopener noreferrer">预警信号ICON</a> @岩鸣杨子</p>
  </section>
</article>

<section class="mx-auto max-w-3xl px-4 pb-16">
  <h2 class="mb-8 text-2xl font-bold text-neutral-900 dark:text-white" id="更新日志">更新日志</h2>
  <div class="space-y-8">
    {#each changelogEntries as entry, index}
      <div use:visibleList={index}>
        <h3 class="mb-3 text-lg font-semibold text-neutral-900 dark:text-white">{entry.date}</h3>
        <div class="pl-4">
          <h4 class="mb-2 text-base font-medium text-neutral-800 dark:text-neutral-200">{typeLabels[entry.type]}</h4>
          <p class="leading-relaxed text-neutral-700 dark:text-neutral-300">
            {entry.description}
            {#if entry.contributor}
              <strong class="ml-1 text-neutral-800 dark:text-neutral-200">{entry.contributor}</strong>
            {/if}
          </p>
        </div>
      </div>
    {/each}
  </div>
</section>

<Footer />
