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
  title: "iPod Classic",
  titleZh: "复古转盘播放器",
  categoryLabel: "UI Design",
  year: "2026",
  client: "个人项目",
  role: "设计 · Android 开发",
  summary:
    "在 Android 手机上重现经典 iPod Classic：竖屏用点按转盘浏览本地音乐，横屏切换成带实时波形的台式收音机。",
};
