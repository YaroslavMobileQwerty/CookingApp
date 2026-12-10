export interface RecipeNoteRow {
  key: string;
  text: string;
  // «10 грудня · після готування».
  when: string;
}

export interface RecipeNotesProps {
  notes: RecipeNoteRow[];
  onAdd: () => void;
}
