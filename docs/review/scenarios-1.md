# Review: scenarios, set 1 (`daily`, `living`, `university`, `social`, `professional`, `social-2`)

Read: all 58 scenarios, every node, choice, feedback line and ending. All nodes are reachable and every non-ending node has at least two choices.
Reviewed by an AI editor, not a human one.

Overall: the Chinese was natural and the scoring sound. The main weaknesses were (1) replies that fitted one incoming choice but not another, (2) British English in all six files, (3) a few contradictions with the story bible or simple arithmetic.

## Branches that did not connect
Format: node or choice: before → after (reason).

**daily**
- s-noodles @pay: 都有，都有。一碗十八块。 → 行，没问题！一碗十八块。 ("we have all that" made no sense after "I have my own water")
- s-bubble-tea @hot: 不是，我要热的奶茶。 → 不是，我要喝热的。; @mixup 奶茶十五块 → 一杯十五块 (the learner may have ordered fruit tea)
- s-fruit @melon: 西瓜好吃吗？我想买小的。 → 好啊，我买一个小的。 (her next line never answered the question)
- s-directions @side: 对。车在下边，你看见了吗？那边！ → 嗯，坐车去下边。看见了吗？在那边！ (对 fitted only one of three ways in)
- s-taxi @suspect: 不用，你看… → 不会多要你的！你看… (不用 did not answer "are you trying to overcharge me?")
- s-taxi @quiet: 那我走了啊。 → 那我就走高架了啊。 (they are already driving)
- s-clothes @size: 有。您穿多大的？ → 有，可以试。您穿多大的？ (now answers "can I wear these?" and models 试); @end-good 可以 → 没问题 (one way in was not a question)
- s-haircut @shorter: 没问题，我再剪一点儿。 → 那我后面再剪一点儿。 (没问题 did not follow "it doesn't look good")

**living**
- s-sim-card @photo: 可以，就这个吧。 → 好，那就这个吧，很好记。 (now answers the request for an easier number)
- s-pharmacy @days: 对。 → 嗯。 (对 did not answer "could you write it on the box?")
- s-viewing-flat @bills: 对，水电费和网费自己付 → 水电费和网费都是自己付 (对 contradicted the answer to "are bills included?"); ending no longer claims that you tested everything, since some paths skip it
- s-landlord-repair @free: 有一个坏消息。 → 我有一个坏消息……家里的热水器坏了。 (his next line already knew about the heater)
- s-landlord-repair @tomorrow: 今天师傅肯定没时间了。明天上午十点吧 → 师傅最快也得明天上午十点 (one way in asked for tomorrow, not today)
- s-bank @scam: 可以。 → 没关系，您慢慢写。 (可以 agreed to fill in the form, which the feedback says she can't do)

**university**
- s-absence @test: 好。 → 你先自己看看笔记。 (好 said yes to "teach it to me again")
- s-club @fee: added the time and place (the ending says you know when and where); @racket 行啊，没问题 → 嗯，没问题。对了…; @join added 先别买 (answers "what should I buy?")
- s-language-exchange @speed: 我看美国电影也一样！ → 我看美国电影常常听不懂，他们说得太快了！ ("same here" followed only one of two choices)

**social**
- s-plans: the seven o'clock film led to a three o'clock meeting. Afternoon showing 四点 → 五点半; meeting 三点 → 四点半, which works with both showings.
- s-family @shoes: 我没带礼物，没关系吧？ → 不过我的脚可能太大了。 (her next line admires the gift); background now says you brought fruit
- s-family @leave: added 哎，你怎么站起来了？ (nobody had said they were leaving)
- s-disagree @who: 谁离不开现金？ → 现在谁还需要现金？ (离不开 had been said on only one path)
- s-disagree @granny: 老人可以学啊！我奶奶八十岁了… → 这有什么难的？我奶奶都八十了，还天天用手机买菜呢！ (old people had not been mentioned on two paths)
- s-disagree @yield: added 说实话 (dead batteries had come up on only one path)
- s-misunderstanding @relief: 吓死我了！ → 唉，你真是吓死我了！

**professional**
- s-schedule @pm: 周三下午……三点以后可以 → 下午的话……三点以后可以; @address 对 → 好
- s-progress @help: 问卷短一点儿是对的 → 问卷可以改短一点儿 (it praised an idea two of the choices never offered)
- s-supplier @part: 五百个的话…… → 这周先发五百个的话…… (on one path nobody had mentioned 500)
- s-deadline @push: 不行，就是周三。 → 不行，最早周三。 (Wednesday was new on two paths); background deadline now "Tuesday or Wednesday", so the best answer is one the team can meet

**social-2**
- s-o2-foreigner @life: 哈哈，雨欣，你听见了吗？ → 哈哈，你真会说话！ (one way in never mentioned her)

## Facts and story bible
- s-pharmacy: 我今天吃六片吧 → 我一次吃六片吧 (three times two is six: six a day was the correct dose, scored 0)
- s-absence: test 星期五 → 星期四, office visit 星期四 → 星期三 (there are no classes on Fridays)
- s-o2-compliment: 学了两年 → 学了七年, all three choices and feedback (Alex has studied for seven years)
- s-family: "old house in a lane" → the family lives above the tea shop
- s-family @drink: 来，年轻人，陪我喝一杯！ → 来，小林，陪叔叔喝一杯！ (that is what he calls Alex in the units)
- s-thanksgiving background: "has seen turkey photos" removed (刘杰 later doesn't know what people eat)
- s-o2-favour: room 302 → 602 (this is the dorm; 302 is the landlord scenario)
- s-o2-funny-story: the tissues were ordered a few days ago and came yesterday (they had been ordered and delivered on the same day)
- s-train-help: 不用加钱 → 一般不用加钱; s-bank: "by law" removed; s-viewing-flat utilities 三百 → 三四百 (hedged)
- s-noodles: feedback now warns that the broth may contain meat

## Naturalness
- s-noodles: 面条儿 → 面 (给我面 / 一碗面); 我这儿的面很多呢 → 我这儿有很多面呢; 要，一点儿辣 → 要一点儿辣
- s-fruit: 你用手机吗？ → 你用手机付吗？
- s-pharmacy: 有什么药你不能吃吗？ → 有没有什么药你不能吃？
- s-viewing-flat: 这套房子很多人想要，今天决定最好 → 想租这套房子的人很多，最好今天就决定
- s-landlord-repair: 昨天晚上开始没有热水，灯也不亮 → 从昨天晚上开始就没有热水，机器上的灯也不亮
- s-hospital: 我想等普通医生 → 我排队挂号就行 (translationese)
- s-club: 大家好认识你 → 这样大家就知道你是谁了
- s-group-project: 都你讲吧 → 都你来讲吧
- s-plans: 你问什么？ → 你问这个做什么？ (the old line did not mean "why are you asking?")
- s-apology: 我起晚了……下午睡觉，忘了时间 → 我睡过头了……下午想睡一会儿，没听见手机响 (起晚了 is for mornings; also explains the missed calls)
- s-family: 你有没有女朋友、男朋友啊？ → 你有女朋友了吗？
- s-disagree: 你的脸可不是这么说的 → 你的表情…; 一点儿都不吵架 → 想吵都吵不起来
- s-misunderstanding: 连李老师我也有意思 → 我对李老师也很有意思 (对 was missing, which spoiled the joke)
- s-self-intro: 我有很多要学的，请大家多帮助我 → 我要学的还很多，请大家多多帮助
- s-supplier: 合同上是十五号 → 合同上写的是十五号; s-complaint: 盖子关好 → 盖子盖好
- s-o2-cats-dogs: 睡觉了 → 睡着了 (twice); s-o2-film: 保证不睡觉 → 保证不睡着
- s-o2-bill: 扫码买好了 → 扫码买好单了; s-o2-favour: 小车 → 小推车
- s-o2-badminton: 咱们在里面打球，哪儿有风？ → 这儿是体育馆，哪儿有风？
- s-o2-breakup: 看不到以后 → 看不到未来; 你难受就难受 → 难受就难受吧

## Feedback
- s-homework: mentions 什么时候交？ as what students usually say
- s-schedule: 这里是 + company is fine on the phone; 方女士 is as good as 方小姐
- s-deadline: gloss "Mr Ma (total boss)" → 总 is short for 总经理

## English
Roughly 300 lines changed to American usage: apartment, elevator, line, pants, movie, package, roommate, mom, cafeteria, takeout, semester, resume, ATM, first floor, percent, Mr., -ize/-or spellings, and phrases such as "at the weekend", "half six", "have you got", "straight away", "Touch wood". Scenario and node ids (`s-viewing-flat`, `s-parcel`, `@colour`) are unchanged because other files refer to them.

## Pinyin
Thirteen fixes in `content/readings/rev-sc1.txt`, including 干了一件 gàn, 下周一行不行 (was read yīháng), 睡过头 guòtóu, 喂！ wèi, 做得到 zuò de dào. `喂，作业是什么？` became `喂！…` because a general rule in `rev12.txt` reads every `喂，` as wéi.

## Needs a human
- s-o2-goodbye: only 王浩 sees Alex off, but in unit h4-24 陈雨欣 and 陈叔叔 are at the airport too. Fine as a separate "what if"; decide whether that is acceptable.
- s-family: 你有女朋友了吗？ is what many mothers would ask, but it assumes a girlfriend. 你有对象了吗？ is neutral and is taught in s-o2-nosy.
- s-schedule: 方小姐 is still used in business, but some younger women prefer 女士. A Shanghai office worker should confirm.
- Prices and rules to recheck from time to time: airport taxi (168), rent (7,000), phone plan (29 yuan for 30 GB), same-day train changes, ID rules for SIM cards.
- s-o2-foreigner: 老外 / 老内 and 歧视 are sensitive; a second native reader should check the tone.
