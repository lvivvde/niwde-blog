import type { ImageMetadata } from 'astro';
import type { CollectionEntry } from 'astro:content';
import flag from '../assets/illustrations/flag.webp';
import relay from '../assets/illustrations/relay.webp';
import observatory from '../assets/illustrations/observatory.webp';
import { getPostSlug } from '../categories';

export type Post = CollectionEntry<'blog'>;

// An explicit cover in the article always wins. Keep editorial artwork out of the Markdown.
const illustrations = new Map<string, ImageMetadata>([
  ['cs224r-learning-notes-1-11', flag],
  ['mit6824-learning-notes-day-1', relay],
  ['cs336-learning-notes-day-12', observatory],
]);

export const coverFor = (post: Post) => post.data.heroImage ?? illustrations.get(getPostSlug(post.id));
export const postUrl = (post: Post) => `/blog/${getPostSlug(post.id)}/`;
export const tagUrl = (tag: string) => `/blog/?tag=${encodeURIComponent(tag)}`;

// Estimate reading time from Han characters and words, ignoring Markdown links' destinations.
export function readingMinutes(post: Post) {
  const text = (post.body ?? '').replace(/\]\([^)]*\)/g, ']').replace(/https?:\/\/\S+/g, '');
  const units = text.match(/\p{Script=Han}|[\p{Script=Latin}\p{N}]+/gu);
  return Math.max(1, Math.ceil((units?.length ?? 0) / 400));
}

// The early journal entries share a title and only differ in the study day.
const topics = new Map<string, string>([
  ['cs336-learning-notes', 'BPE 与浮点数'],
  ['cs336-learning-notes-day-2', 'RoPE 与 KV Cache'],
  ['cs336-learning-notes-day-3', '注意力与 MoE'],
  ['cs336-learning-notes-day-4', 'FlashAttention'],
  ['cs336-learning-notes-day-5', 'GPU Kernel'],
  ['cs336-learning-notes-day-6', '4D 并行'],
  ['cs336-learning-notes-day-7', '缩放定律与推理'],
  ['cs336-learning-notes-day-8', '训练配方与评测'],
  ['cs336-learning-notes-day-9', '训练数据'],
  ['cs336-learning-notes-day-10', '数据清洗'],
  ['cs336-learning-notes-day-11', 'SFT 与 RLHF'],
  ['cs336-learning-notes-day-12', '多模态与推理'],
]);

export function shortTitle(post: Post) {
  const slug = getPostSlug(post.id);
  const topic = topics.get(slug);
  if (topic) return `CS336 第${slug.match(/\d+$/)?.[0] ?? '1'}天 · ${topic}`;
  return post.data.title.replace(' 学习记录与复盘：', ' · ');
}

export function previewText(post: Post) {
  // Prefer section titles when the original summary only repeats the date.
  if (/^斯坦福 CS336 第.+天的学习记录。$/.test(post.data.description)) {
    const headings = Array.from((post.body ?? '').matchAll(/^### (.+)$/gm), ([, heading]) => heading);
    if (headings.length) return headings.slice(0, 3).join(' · ');
  }
  return post.data.description;
}
