# Review: lessons h1-01 to h3-20, and missions

Machine review: no human Mandarin teacher has read these changes, so `reviewed: no` still applies.

Read: every line of the 48 lesson files (96 dialogues), all 14 missions (290 exercises), and the generated pinyin of every lesson line. 40 lesson files and `content/missions.json` changed. `node tools/build-content.mjs --check lessons`: no errors, no warnings. `missions.json` parses. Mission facts come from the units, the linked conversations and general knowledge; prices, opening rules and transport rules were not looked up.

## Lessons: facts and continuity
| Lesson | Before → after | Reason |
|---|---|---|
| h1-02 | 那是我们的房间 (said at the front desk) → 我们的房间是六零八 | They can't see the room from there |
| h2-01 | 七八站，二十多分钟 → 六七站，十几分钟 (question and options too) | Line 10 from 同济大学 to 南京东路 is six stops |
| h2-04 | Alex: 鱼很好吃 → 他们说鱼很好吃 | In the unit he ate too slowly to get any fish |
| h2-06 | Friday class → Wednesday; scenes now Monday morning and Tuesday at three | No Friday classes; matches the unit |
| h2-08 | 快要五十岁了 → 都四十多岁了, with new options | 李老师 is about 45 |
| h2-10 | Alex picks up the noodles → 王浩 does | Matches the unit; both questions adjusted |
| h2-13 | 你准备了多长时间？两天。 → 你就准备了两天吧？ | Alex already knows this in the unit |
| h2-14 | 现在天都晴了 → 天还阴着呢，希望下午能晴 | In the unit it clears up only in the afternoon |
| h3-01 | "The evening they get the keys" → "A few days before the move" | They have no keys at that point |
| h3-02 | 箱子怎么还是空的 → 怎么一半还是空的 | He has eleven full boxes the next day |
| h3-12, 15, 20 | "Mr. Li" → "Professor Li" | Settled fact |

## Lessons: Chinese
| Lesson | Before → after | Reason |
|---|---|---|
| h1-01 | 您……名字是，人不是！ → 名字对，人不对！ | The original isn't a sentence people say |
| h1-03 | 你的课是几点 → 你几点上课 | Natural order |
| h1-10 | 你怎么样 / 我生病 → 你病了 / 我生病了 | Change of state needs 了 |
| h1-11 | Option 他妈妈的 → 苏菲的 | One character away from a swear word |
| h1-12 | 为什么 → 怎么 in two questions | 为什么 is a level 2 word |
| h2-04 | 女孩儿一般吃小碗 → 她的是小碗 | Stereotype |
| h2-07 | 一个床 → 一张床; 说一晚上话 → 说一晚上的话 | Measure word; missing 的 |
| h2-09 | 这个花, 十几个 → 这朵花, 十几朵; 你是什么意思 → 你这是什么意思 | Measure word; the original sounds hostile |
| h2-12 | 你还去买了包子 → 你还去买包子了 | Position of 了 |
| h2-13 | 最后那个题这么难 → 最后一题怎么这么难; 您这样不好 → 您怎么这样啊 | Idiom |
| h2-15 | 拿着红包来，给奶奶 → 拿着红包去，还给奶奶 | He is going there, and giving it back |
| h2-16 | 经常想您的面 → 经常想吃您的面; 也能那样说 → 也能像你那样说 | Idiom |
| h3-04 | 写下来 → 记下来 | On the phone you "note down" |
| h3-05 | 连到微信上，一扫 → 绑到微信上，扫一下; 那双鞋 → 那只鞋 | Usual word for linking a card; there is one shoe |
| h3-08 | 坏了的包子 → 放坏了的包子; 休假半天 → 休半天假; 我朋友也是 → 我朋友也一直在照顾我 | Idiom; 休假 is separable; "same here" had nothing to refer to |
| h3-10 | 心里热 → 喝完身上热; 我跟昨天穿得一样 → 我穿得跟昨天一样 | 心里热 is about feelings; word order |
| h3-12 | 你同意来，还是不同意 → 你来还是不来; 今天有点儿难 → 这个有点儿难 | Translated from English |
| h3-15 | 放学以后 → 下课以后 | 放学 is for schoolchildren |
| h3-17 | 谁说什么它都不听 → 谁的话它都不听 | Idiom |
| h3-19 | 喜欢听真的 → 喜欢听真话; 我开店不久 → 我刚开店不久 | Wrong word; missing 刚 |
| h3-20 | 让您等久了 → 让您久等了; 都很聪明 (of questions) → 每个都问得很好; 比你早知道 → 比你先知道; 才回 → 才回信 | Set phrase; 聪明 is for people; word order; missing object |

## Missions
| Mission | Before → after | Reason |
|---|---|---|
| m-first-day | You meet 王浩 in the dorm → he meets you at arrivals, and step 4 is meeting 陈雨欣 | h1-01 and h1-02; m-birthday also says he came to the airport |
| m-first-day | Room 305 → 608 | Settled fact |
| m-first-day | Line 2, change at 龙阳路 for Line 16 → change at 南京东路 for Line 10; ask the way to 同济大学 | Line 16 doesn't go to the campus |
| m-first-day | "Order your first dinner" → "Order your first bowl of noodles"; diary model rewritten | The linked conversation is at lunchtime |
| m-saturday | Card: 你做的面, 你是我…好朋友 → 您做的面, 认识您，我很高兴 | 您 to an older woman |
| m-sick | Quiz on 星期五 → 星期四 | No Friday classes; the linked conversation says Thursday |
| m-sick | 你快点儿好吧 → 你快点儿好起来吧 | Idiom |
| m-internship | Be there at 8:50, arrive 8:55 → 8:45, arrive 8:50 | The next step, at reception, starts at ten to nine |
| m-apartment | 押一付三, ¥23,200 → 押一付一, ¥11,600 | The same contract, and m-repair, have rent paid every month. The explanation still covers 押一付三 |
| m-apartment | "Who pays?" no longer accepts 谁来修 | That asks who does the repair |
| m-apartment | Option "by the elevator" → "on the stairs"; 以后晚上十点以后 → 从今天起，晚上十点以后 | The building has no elevator; repeated 以后 |
| m-birthday | Limit ¥600 → ¥500 | 王浩 isn't paying, so five people pay |
| m-birthday | 他打球的时候，鞋都破了 → 他打球穿的那双鞋都破了 | Read as if the shoes tore during a game |
| m-group | 你更想写…还是更想做 → 你是想写…还是想做; 得到练习 → 练习到 | Translated from English |
| m-group | Option "To get away from her roommate's music" → "Because it's cheap" | She does complain about a noisy dorm, so it was half right |
| m-repair | Room 602 → 502 | Settled fact |
| m-repair | Removed 请您…吗？, 麻烦您…吗？, 能不能…吗？ from the accepted answers | Ungrammatical |
| m-last-week | One year → two years throughout | Alex leaves two years after he arrived |
| m-last-week | 少辣 → 多辣 as "the usual" | By HSK 4 he orders 多辣 (h4-23) |
| m-last-week | Gate 72 → Gate 7 | h4-24 |
| m-last-week | 我没赶上过火车 → 我误过火车 | The original can mean "I've never once caught a train" |
| m-last-week | Power bank rule | Now also tells the learner to check the airline's size limit |

Accepted answers were added to 17 `type` exercises (forms with 您好, 不好意思, 马上, 能不能 and so on). Every answer is stored as option 0; the app shuffles the options, so this is fine.

## Pinyin
Narrow fixes are in `content/readings/rev-les.txt`: 还给 huán, 的话 de huà, 再说 zài shuō, V得到 de dào, 十分 shí fēn, 倒水 dào, 一头 yī tóu, 只要 zhǐ yào, and capitals for 王, 张, 方, 小雨 and 虹桥.

## Needs a person
Not fixed, because the cause is outside these files:
1. **有一点儿 is shown as yǒudiǎnr** (the 一 is missing) in 28 of 29 places in the built content. The unit word 有（一）点儿 passes its short reading to the long form in `tools/build-content.mjs`. Only the four lesson lines are corrected here.
2. **m-last-week and h4-18 disagree.** In the unit the lease ends in July and Alex moves behind the tea shop. In the mission he hands back the apartment in his last week, because it links to `s-l2-deposit`. The farewell dinner is also the night before the flight, but a week before it in h4-23.
3. **`s-l2-deposit`**: the deposit is ¥3,500, but one month's rent in the missions is ¥5,800.
4. **`s-u2-farewell`** speaks of one year with 李老师 (这一年, "taught you for a year"). It should be two.
5. **m-internship starts on a Monday.** 1 July is a Wednesday in the calendar the story follows (2 September a Tuesday, 31 August a Monday).
6. **南京东路** is "Nanjing East Road" in the units, and now in the missions, but "East Nanjing Road" in `s-directions`.
7. h2-13 puts Alex in Class 1 and h3-15 says 二班. A new semester may explain it.

A native speaker's ear is wanted for: 林先生 from the dorm desk (h1-02; 林安同学 may be better), 那么 in the photo lines of h2-10, and 这个有点儿难 as a polite way to turn someone down (h3-12).

Changed lines need new audio clips.
