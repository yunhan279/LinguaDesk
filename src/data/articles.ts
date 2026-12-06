import type { Article } from '../types';

/**
 * 内置文章均为本项目原创撰写，未使用任何受版权保护的外刊原文，
 * 目的是在无网络环境下也能完整演示「阅读 → 查词 → 复习」闭环。
 * 若需接入真实外刊，请在设置/扩展中自行处理授权与来源标注。
 */
export const articles: Article[] = [
  {
    id: 'night-sky',
    title: 'The Slow Return of the Night Sky',
    subtitle: '光污染是少数可以「立刻逆转」的环境问题，但我们很少认真对待它。',
    source: 'LinguaDesk 原创编辑部',
    author: 'LinguaDesk Editorial',
    license: 'CC BY-NC-SA 4.0',
    publishDate: '2026-11-02',
    tags: ['环境', '科学', '说明文'],
    content: `For most of human history, the night sky was a shared inheritance. Sailors steered by it, farmers planted by it, and poets argued about it. Today, roughly one third of humanity lives under skies so bright that the Milky Way is invisible. The glow above our cities is not a natural phenomenon; it is a form of pollution that we rarely notice because it arrives gradually, one streetlight at a time.

Light pollution differs from other environmental problems in an uncomfortable way. It is almost entirely reversible. A river poisoned by industrial waste may take decades to recover, but a sky can darken the moment a badly designed lamp is replaced. Astronomers have known this for years, yet the case for darker skies is often framed as a hobbyist's complaint. That framing is a mistake. Artificial light at night disrupts the sleep cycles of humans, confuses migrating birds, and draws newly hatched sea turtles away from the ocean.

Some cities have begun to respond. Flagstaff, Arizona, adopted lighting rules in the 1950s, long before the phrase "light pollution" was fashionable. Its streetlights point downward, its signs are shielded, and its observatories still function. Residents did not surrender comfort; they merely accepted that illumination should be deliberate rather than abundant.

The lesson is not that we should switch everything off. Darkness is not a punishment, and no reasonable person wants unlit stairwells. The lesson is that light, like water or attention, is a resource that deserves measurement. A lamp that throws half its energy into the sky is not generous; it is wasteful.

On a clear night in a dark place, the Milky Way appears as a pale band, faint enough that you might mistake it for a cloud. People who see it for the first time often fall silent. We did not invent that silence. We simply built over it. Restoring it may be one of the cheapest environmental victories available to us — a rare case where progress means turning things down.`,
  },
  {
    id: 'forgetting',
    title: 'Why We Forget What We Read',
    subtitle: '「读懂了」和「记住了」是两种完全不同的体验，而我们常常把它们混为一谈。',
    source: 'LinguaDesk 原创编辑部',
    author: 'LinguaDesk Editorial',
    license: 'CC BY-NC-SA 4.0',
    publishDate: '2026-11-09',
    tags: ['学习科学', '认知', '议论文'],
    content: `Every year, millions of people finish a book and discover, a month later, that they can recall almost nothing about it. The experience feels like a personal failure, but it is closer to a design flaw in the way we read. We treat reading as an act of consumption: the pages go by, and we assume the ideas have been stored. In reality, memory is not a warehouse. It is a set of connections that must be rebuilt, repeatedly, before it holds.

Researchers who study learning describe two distinct experiences that feel identical from the inside. Fluency is the smooth sensation of understanding a sentence as you move through it. Retention is the ability to reconstruct that sentence a week later without help. Fluency is easy to produce and easy to mistake for learning; retention is slow, uncomfortable, and easily postponed.

The remedy is unglamorous. Close the book and try to summarize the argument in your own words. Wait a day, then try again. Ask yourself which claim you found least convincing, and why. These small acts of retrieval feel less productive than rereading, but they leave a deeper trace. Highlighting, by contrast, feels productive and leaves almost nothing, because the pen is doing the remembering.

A second problem is that we read for completion rather than for use. A finished book feels like an achievement, even if none of its ideas ever touch our work. The readers who remember most are rarely the fastest; they are the ones who stop, argue with the author, and connect a paragraph to something they already know.

None of this requires discipline on the scale of a new year's resolution. It requires ten minutes after each chapter, and a willingness to be bored. The reward is not a better memory in general, but a library of ideas you can actually enter. A book you cannot recall is not a loss of time; it is a debt your future self will quietly pay.`,
  },
  {
    id: 'village-bakery',
    title: 'The Quiet Economics of a Village Bakery',
    subtitle: '一家不肯冷冻面团的小面包店，如何成为小镇统计学无法捕捉的价值。',
    source: 'LinguaDesk 原创编辑部',
    author: 'LinguaDesk Editorial',
    license: 'CC BY-NC-SA 4.0',
    publishDate: '2026-11-16',
    tags: ['经济', '社会观察', '叙事'],
    content: `On the edge of a market town, a bakery opens at four in the morning and closes when the last loaf is sold. It employs six people, none of whom has a title, and it has survived three recessions, two rent increases, and one supermarket that arrived with lower prices and brighter lights.

Economists would describe the bakery as inefficient. Its ovens are small, its deliveries are manual, and its owner refuses to freeze dough. Yet it supplies something that the supermarket cannot: a reason for people to walk into the centre of town. Customers come for bread, but they also come for conversation, for the smell, for the momentary sense that their neighbourhood has a heart.

This is the part of an economy that statistics struggle to capture. A spreadsheet records revenue and costs; it does not record the value of a place where an elderly man is greeted by name. The bakery's owner understands this intuitively. She keeps a stool by the window for regulars, and she has been known to extend credit to families whose wages arrive late.

None of this is sentimental. The bakery is a business, and it must pay its bills. But its survival depends on a kind of reciprocity that cannot be automated. When the town council considered a new parking scheme that would have removed the pavement where customers queue, the regulars protested, and the scheme was quietly dropped.

The episode suggests a modest conclusion. Efficiency is a useful measure, but it is not the only one. Some institutions are valuable precisely because they are not optimized — because they leave room for slowness, familiarity, and the small inefficiencies that make a community tolerable. A village without a bakery would not collapse. It would simply be poorer in a way that no balance sheet would ever show.`,
  },
];

export const articleById = (id: string | undefined) =>
  articles.find((article) => article.id === id);
