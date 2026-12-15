export type IpodProject = {
  slug: string;
  index: string;
  title: string;
  titleZh: string;
  categoryLabel: string;
  year: string;
  client: string;
  role: string;
  summary: string;
};

export const IPOD_PROJECT: IpodProject = {
  slug: "ipod-classic",
  index: "15",
  title: "PocketPod",
  titleZh: "复古转盘播放器",
  categoryLabel: "UI Design",
  year: "2026",
  client: "个人项目",
  role: "设计 · Android 开发",
  summary:
    "PocketPod 是一款安卓复古音乐播放器。用转盘挑歌，横过手机听磁带、黑胶和 CD。支持本地无损音乐和网易云音乐。",
};
