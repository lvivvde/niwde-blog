import { siteConfig as deployment } from '../site.config.mjs';

export const siteConfig = {
	title: 'Niwde',
	description: '游戏后端、AI 开发、项目实验与学习笔记。',
	origin: deployment.origin,
	github: 'https://github.com/lvivvde',
	navigation: [
		{ label: '首页', href: '/', icon: 'home' },
		{ label: '文章', href: '/blog/', icon: 'book' },
		{ label: '分类', href: '/categories/', icon: 'stack' },
		{ label: '项目', href: '/projects/', icon: 'cube' },
		{ label: '资料', href: '/resources/', icon: 'layers' },
		{ label: '关于', href: '/about/', icon: 'person' },
	],
} as const;
