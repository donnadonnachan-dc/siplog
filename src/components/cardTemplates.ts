export type CardTemplateId = 'blank' | 'scrapbook' | 'magazine' | 'ticket';

export interface CardTemplateMeta {
  id: CardTemplateId;
  name: string;
  swatch: string;
}

/**
 * Extensible registry for single-cup collectible card templates.
 * Add new template definitions here and render them in DrinkPosterModal.
 */
export const CARD_TEMPLATES: CardTemplateMeta[] = [
  { id: 'blank', name: '空白', swatch: '#FFFFFF' },
  { id: 'scrapbook', name: '韩系手账', swatch: '#E9CFCB' },
  { id: 'magazine', name: '咖啡杂志', swatch: '#D9B49A' },
  { id: 'ticket', name: '复古票根', swatch: '#CBB994' },
];
