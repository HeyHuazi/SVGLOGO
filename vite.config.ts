import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vitest/config';

export default defineConfig({
	plugins: [sveltekit()],
	// 暴露 PUBLIC_* 前缀变量给客户端 import.meta.env（51LA 统计等）；
	// AI_API_KEY 等无 PUBLIC_ 前缀的密钥仍不会进入客户端产物
	envPrefix: 'PUBLIC_',
	test: {
		include: ['src/**/*.{test,spec}.{js,ts}']
	}
});
