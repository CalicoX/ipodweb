/**
 * Albums shown by the Cover Flow intro (section 01) and on the model's
 * Cover Flow screen. Cover art comes from the Apple Music catalogue (HK store).
 */
export type CoverAlbum = {
  id: string;
  artist: string;
  title: string;
  src: string;
};

export const COVER_ALBUMS: CoverAlbum[] = [
  { id: "hins-01", artist: "张敬轩", title: "No. Eleven", src: "/covers/albums/hins-01.jpg" },
  { id: "joey-01", artist: "容祖儿", title: "喜歡祖兒 4", src: "/covers/albums/joey-01.jpg" },
  { id: "hins-02", artist: "张敬轩", title: "Senses Inherited", src: "/covers/albums/hins-02.jpg" },
  { id: "joey-02", artist: "容祖儿", title: "Give Love a Break", src: "/covers/albums/joey-02.jpg" },
  { id: "hins-03", artist: "张敬轩", title: "The Brightest Darkness", src: "/covers/albums/hins-03.jpg" },
  { id: "joey-03", artist: "容祖儿", title: "薛丁格的貓", src: "/covers/albums/joey-03.jpg" },
];
