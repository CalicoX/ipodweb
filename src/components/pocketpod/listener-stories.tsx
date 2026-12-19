"use client";

import { useState } from "react";

const stories = [
  ["🐈", "橘子汽水", "横过来那一刻，手机支架终于有了正经工作。现在它是我的桌面 CD 机。"],
  ["🌙", "晚安电台", "睡前换成夜色皮肤，把亮度调低，听完这一面就睡。"],
  ["🐼", "竹林来信", "为了看专辑墙，周末把电脑里那些缺封面的老歌全补齐了。"],
  ["🛸", "飞碟观察员", "透明碟片转起来的时候，我居然在找退碟键。"],
  ["🎨", "小满画室", "画画时喜欢放黑胶模式。画累了就盯着唱片上的小字转两圈。"],
  ["🐧", "零下三度", "地铁进隧道，信号没了。还好出门前传了两张专辑，刚好听到公司。"],
  ["🍋", "柠檬冰", "经典银配蓝色选中条，这个颜色我记了好多年。"],
  ["🐸", "池塘边", "本来要找首歌，结果点进小游戏。歌还没选好，车先到站了。"],
  ["🌻", "向日葵小店", "开店第一件事，手机横过来放在收银台。今天让磁带机值班。"],
  ["🦊", "阿栗", "转过头再往回拨一格，手指比我更早想起来怎么用。"],
  ["🐳", "蓝鲸慢游", "有时候忘了歌名，翻到那张蓝色封面，一下就知道是它。"],
  ["☕", "半杯拿铁", "手冲咖啡要等三分钟，正好听完一首歌，看着两个磁带卷轴慢慢转。"],
  ["🪐", "星期六号", "像素皮肤的绿字让我想起家里第一台电脑。就差开机那声嘀了。"],
  ["🐻", "熊仔不忙", "把爸妈车里常放的歌凑成了一张歌单。第一首刚响，后座就开始合唱。"],
  ["🍑", "桃子罐头", "竖着用极光蓝，横过来换成透明 CD。两种都喜欢，省得选了。"],
  ["🎧", "左耳频道", "以前听歌总按随机，最近倒是喜欢照着专辑顺序，从头听到尾。"],
  ["🐙", "八只手", "翻盖掌机的十字键太眼熟了，下意识就想按两下找存档。"],
  ["🌲", "松林散步", "翻出一段好多年前的现场录音，前奏还没响，先听见了自己在欢呼。"],
  ["🍞", "吐司边边", "早上切到收音机界面，再把手机靠在面包机旁边。厨房有点像老电影了。"],
  ["🐇", "月兔慢递", "小时候录磁带，最怕最后一首差半分钟放不下。看到这两个小轮子就想起来了。"],
] as const;

export function ListenerStories() {
  const [paused, setPaused] = useState(false);
  return (
    <section className="pod-listeners" aria-labelledby="listeners-title" data-paused={paused}>
      <div className="pod-listener-heading">
        <div>
          <h2 id="listeners-title">听歌这件小事</h2>
          <p>以下 20 条短评与昵称均为虚构，用来展示听歌场景。</p>
        </div>
        <button type="button" onClick={() => setPaused(!paused)}>
          {paused ? "继续滚动" : "暂停滚动"}
        </button>
      </div>
      {[stories.slice(0, 10), stories.slice(10)].map((row, index) => (
        <div className="pod-story-window" key={index}>
          <div className="pod-story-track">
            {[0, 1].map(copy => (
              <ul key={copy} aria-hidden={copy === 1 || undefined}>
                {row.map(([avatar, name, story]) => (
                  <li key={name}>
                    <strong><span aria-hidden="true">{avatar}</span>{name}</strong>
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
