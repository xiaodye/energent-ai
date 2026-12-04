export type DetailTab =
  | {
      id: string;
      kind: 'image';
      title: string;
      badge: string;
      url: string;
      originalPath?: string;
    }
  | {
      id: string;
      kind: '3d';
      title: string;
      badge: string;
      url: string;
      originalPath?: string;
    }
  | {
      id: string;
      kind: 'markdown';
      title: string;
      badge: string;
      content: string;
      subtitle?: string;
      isCode?: boolean;
    }
  | {
      id: string;
      kind: 'remote_text';
      title: string;
      badge: string;
      url: string;
      originalPath?: string;
    }
  | {
      id: string;
      kind: 'unsupported';
      title: string;
      badge: string;
      url: string;
      originalPath?: string;
      extension: string;
    };
