import { useEnglish } from "@/components/pocketpod/language";
const originalStories = [
  [0, "橘子汽水", "横过来那一刻，手机支架终于有了正经工作。现在它是我的桌面 CD 机。"],
  [1, "晚安电台", "睡前换成夜色皮肤，把亮度调低，听完这一面就睡。"],
  [2, "竹林来信", "为了看专辑墙，周末把电脑里那些缺封面的老歌全补齐了。"],
  [3, "飞碟观察员", "透明碟片转起来的时候，我居然在找退碟键。"],
  [4, "小满画室", "画画时喜欢放黑胶模式。画累了就盯着唱片上的小字转两圈。"],
  [5, "零下三度", "地铁进隧道，信号没了。还好出门前传了两张专辑，刚好听到公司。"],
  [6, "柠檬冰", "经典银配蓝色选中条，这个颜色我记了好多年。"],
  [7, "池塘边", "本来要找首歌，结果点进小游戏。歌还没选好，车先到站了。"],
  [8, "向日葵小店", "开店第一件事，手机横过来放在收银台。今天让磁带机值班。"],
  [9, "阿栗", "转过头再往回拨一格，手指比我更早想起来怎么用。"],
  [10, "蓝鲸慢游", "有时候忘了歌名，翻到那张蓝色封面，一下就知道是它。"],
  [11, "半杯拿铁", "手冲咖啡要等三分钟，正好听完一首歌，看着两个磁带卷轴慢慢转。"],
  [12, "星期六号", "像素皮肤的绿字让我想起家里第一台电脑。就差开机那声嘀了。"],
  [13, "熊仔不忙", "把爸妈车里常放的歌凑成了一张歌单。第一首刚响，后座就开始合唱。"],
  [14, "桃子罐头", "竖着用极光蓝，横过来换成透明 CD。两种都喜欢，省得选了。"],
  [15, "左耳频道", "以前听歌总按随机，最近倒是喜欢照着专辑顺序，从头听到尾。"],
  [16, "八只手", "翻盖掌机的十字键太眼熟了，下意识就想按两下找存档。"],
  [17, "松林散步", "翻出一段好多年前的现场录音，前奏还没响，先听见了自己在欢呼。"],
  [18, "吐司边边", "早上切到收音机界面，再把手机靠在面包机旁边。厨房有点像老电影了。"],
  [19, "月兔慢递", "小时候录磁带，最怕最后一首差半分钟放不下。看到这两个小轮子就想起来了。"],
] as const;

const englishStories = [
  [0, "Orange Soda", "My phone stand finally has a job. One turn and I’ve got a CD player on my desk."],
  [1, "Goodnight Radio", "Night skin, brightness down. I’ll go to sleep when this side ends."],
  [2, "Bamboo Letters", "I spent the weekend filling in missing artwork just so I could flip through my albums."],
  [3, "Disc Spotter", "When the disc started spinning under that clear lid, I caught myself looking for Eject."],
  [4, "Xiaoman Studio", "I put on vinyl while I paint. On breaks I watch the tiny print go round."],
  [5, "Minus Three", "Lost signal in the tunnel. Good thing I’d loaded two albums before I left. They got me to work."],
  [6, "Lemon Ice", "Silver with that blue highlight. I’ve remembered that color for years."],
  [7, "By the Pond", "Went to pick a song, opened a game instead. My stop came before I’d picked a track."],
  [8, "Sunflower Shop", "First thing when I open up, I turn my phone sideways by the register. Cassette duty today."],
  [9, "A Li", "One click too far, then one back. My thumb remembered before I did."],
  [10, "Blue Whale", "I forgot the title, but the second I saw that blue cover I knew it was the one."],
  [11, "Half a Latte", "Three minutes for a pour-over. Just enough for one song and a little reel watching."],
  [12, "Saturday", "Those green pixels remind me of our first computer. All it needs is the beep."],
  [13, "Busy Bear", "I made a playlist of songs from my parents’ car. The back seat was singing by track one."],
  [14, "Canned Peaches", "Aurora upright, clear CD player sideways. I love both and I don’t have to pick."],
  [15, "Left Ear", "I used to hit shuffle every time. Lately I’ve been playing whole albums in order."],
  [16, "Eight Hands", "That D-pad felt so familiar I almost went looking for a saved game."],
  [17, "Pine Walk", "Found an old live recording. Before the intro I could hear myself cheering."],
  [18, "Toast Crusts", "Radio mode next to the toaster in the morning makes my kitchen feel like an old movie."],
  [19, "Moon Rabbit", "As a kid I’d worry the last song wouldn’t fit on the tape. Two little reels brought it all back."],
] as const;

export function ListenerStories() {
  const en = useEnglish();
  const stories = en ? englishStories : originalStories;
  return (
    <section className="pod-listeners" aria-labelledby="listeners-title">
      <h2 className="pod-listener-heading" id="listeners-title">{en ? "From our listeners" : "用户好评"}</h2>
      {[stories.slice(0, 10), stories.slice(10)].map((row, index) => (
        <div className="pod-story-window" key={index}>
          <div className="pod-story-track">
            {[0, 1].map(copy => (
              <ul key={copy} aria-hidden={copy === 1 || undefined}>
                {row.map(([avatar, name, story]) => (
                  <li key={name}>
                    <strong>
                      <span
                        aria-hidden="true"
                        style={{ backgroundPosition: `${(avatar % 5) * 25}% ${Math.floor(avatar / 5) * 100 / 3}%` }}
                      />
                      {name}
                    </strong>
                    <p>{story}</p>
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}
