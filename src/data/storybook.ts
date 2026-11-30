export interface StoryPanel {
  id: number;
  title: string;
  imageSrc: string;
  fallbackSrc: string;
  alt: string;
  caption: string;
  speechBubble?: {
    speaker: string;
    text: string;
    position: 'top-left' | 'top-right';
  };
}

export const STORY_TITLE = 'Fox and Wolf, Sheeps';
export const STORY_MORAL = 'Cleverness is stronger than greed and strength.';

const BASE = import.meta.env.BASE_URL;

export const STORY_PANELS: StoryPanel[] = [
  {
    id: 1,
    title: 'Panel 1 · The Greedy Plan',
    imageSrc: `${BASE}assets/story/panel-1.jpg`,
    fallbackSrc: `${BASE}assets/aistudio/image_ee3a91d6.png`,
    alt: 'A big greedy grey wolf leans toward a clever orange fox sitting on a mossy log in a bright green forest, asking for help.',
    caption: 'Greedy wolf asks clever fox to help catch the gentle sheep.',
    speechBubble: {
      speaker: 'Wolf',
      text: 'Help me catch that gentle sheep!',
      position: 'top-right',
    },
  },
  {
    id: 2,
    title: 'Panel 2 · A Secret Warning',
    imageSrc: `${BASE}assets/story/panel-2.jpg`,
    fallbackSrc: `${BASE}assets/aistudio/image_2c4852cd.png`,
    alt: 'The clever orange fox leans in to secretly warn the small white sheep with a blue bell collar while the wolf watches from the bushes.',
    caption: 'Clever fox warns the sheep secretly.',
    speechBubble: {
      speaker: 'Fox',
      text: 'Climb the high rock and sound brave!',
      position: 'top-left',
    },
  },
  {
    id: 3,
    title: 'Panel 3 · The Big Brave Voice',
    imageSrc: `${BASE}assets/story/panel-3.jpg`,
    fallbackSrc: `${BASE}assets/aistudio/image_b8a73e40.png`,
    alt: 'Standing tall atop a high mossy rock, the small white sheep shouts boldly down while the wolf freezes in fright and the fox smiles.',
    caption:
      'Sheep stands on a high rock and shouts in a big brave voice, “I am not a small sheep! I am a monster who eats wolves!”',
    speechBubble: {
      speaker: 'Sheep',
      text: 'I am not a small sheep! I am a monster who eats wolves!',
      position: 'top-left',
    },
  },
  {
    id: 4,
    title: 'Panel 4 · Into the Deep Forest',
    imageSrc: `${BASE}assets/story/panel-4.jpg`,
    fallbackSrc: `${BASE}assets/aistudio/image_33485055.png`,
    alt: 'Terrified by the loud voice and the fox shouting a warning, the grey wolf sprints away deep into the forest while the fox and sheep laugh.',
    caption:
      'Wolf gets scared! Fox shouts, “Oh no! The Sheep Monster! Run!” and wolf runs away deep into the forest and never comes back.',
    speechBubble: {
      speaker: 'Fox',
      text: 'Oh no! The Sheep Monster! Run!',
      position: 'top-left',
    },
  },
  {
    id: 5,
    title: 'Panel 5 · Best Friends Forever',
    imageSrc: `${BASE}assets/story/panel-5.jpg`,
    fallbackSrc: `${BASE}assets/aistudio/image_e46e75ac.png`,
    alt: 'The small white sheep and the clever orange fox hug happily together on a mossy log in the sunlit green forest surrounded by butterflies.',
    caption:
      'Sheep thanks the fox, and they become best friends, happy together in the forest.',
    speechBubble: {
      speaker: 'Sheep',
      text: 'Thank you, clever friend!',
      position: 'top-left',
    },
  },
];
