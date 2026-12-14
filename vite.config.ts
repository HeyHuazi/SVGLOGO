import { sveltekit } from '@sveltejs/kit/vite';
import { normalizePath, type Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

const tunerModule = 'virtual:motion-tuner';
const tunerFile = '/src/ui/MotionTuner.svelte';

function motionTuner(isBuild: boolean): Plugin {
	const resolved = `\0${tunerModule}`;
	return {
		name: 'svglogo-motion-tuner',
		resolveId(id) {
			if (id === tunerModule) return resolved;
		},
		load(id) {
			if (id !== resolved) return;
			return isBuild ? 'export default null;' : `export { default } from '${tunerFile}';`;
		},
		buildEnd(error) {
			if (!isBuild || error) return;
			for (const id of this.getModuleIds()) {
				if (normalizePath(id).split('?')[0].endsWith(tunerFile)) {
					this.error('MotionTuner.svelte entered the production module graph.');
				}
			}
		}
	};
}

export default defineConfig(({ command }) => ({
	plugins: [sveltekit(), motionTuner(command === 'build')],
	// 暴露 PUBLIC_* 前缀变量给客户端 import.meta.env（51LA 统计等）；
	// AI_API_KEY 等无 PUBLIC_ 前缀的密钥仍不会进入客户端产物
	envPrefix: 'PUBLIC_',
	test: {
		include: ['src/**/*.{test,spec}.{js,ts}']
	}
}));
