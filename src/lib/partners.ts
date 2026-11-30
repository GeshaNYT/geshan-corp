// Партнёры — корпорации и команды, с которыми сотрудничаем.
// Хранятся одной записью в site_settings (ключ "partners"), правятся во вкладке «Партнёры».
import { useSaveSetting, useSetting } from "./content";

export interface Partner {
  id: string;
  name: string;
  url: string;
  description: string;
  /** slug совместных проектов — показываются ссылками в карточке */
  projects: string[];
}

export const PARTNERS_KEY = "partners";
const EMPTY: Partner[] = [];

export function usePartners(): Partner[] {
  const list = useSetting<Partner[]>(PARTNERS_KEY, EMPTY);
  return Array.isArray(list) ? list : EMPTY;
}

export function useSavePartners() {
  const save = useSaveSetting();
  return (list: Partner[]) => save(PARTNERS_KEY, list);
}

export function newPartnerId() {
  return `p-${Math.random().toString(36).slice(2, 10)}`;
}
