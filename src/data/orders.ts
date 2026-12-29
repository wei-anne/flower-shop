/** Colour families used by order preferences and colour scoring. */
export type ColorFamily = 'pink' | 'whiteGreen' | 'bluePurple' | 'warm';
export type ColorPref = ColorFamily | 'any';

export const FAMILY_LABEL: Record<ColorPref, string> = {
  pink: '粉色系',
  whiteGreen: '白綠系',
  bluePurple: '藍紫系',
  warm: '暖黃系',
  any: '不指定',
};

/** Which family each flower colour id belongs to. */
export const COLOR_FAMILY: Record<string, ColorFamily> = {
  pink: 'pink',
  red: 'pink',
  white: 'whiteGreen',
  green: 'whiteGreen',
  lightblue: 'bluePurple',
  blue: 'bluePurple',
  purple: 'bluePurple',
  yellow: 'warm',
  orange: 'warm',
  champagne: 'warm',
};

export interface OrderDef {
  id: string;
  customer: string;
  /** Short description shown under the name, e.g. 大學生. */
  who: string;
  /** Avatar tint for the monogram badge (until illustrated portraits arrive). */
  tint: string;
  text: string;
  /** 1–2 intent tags, matched against flower tags. */
  intents: string[];
  palette: ColorPref;
  /** Occasion that some flowers should avoid (FlowerDef.avoidFor). */
  occasion?: string;
}

export const ORDERS: OrderDef[] = [
  {
    id: 'confess_pink', customer: '阿哲', who: '大學生', tint: '#c98a7a',
    text: '下週要跟喜歡的女生告白，想送一束粉粉的花，讓她一看就知道我的心意。',
    intents: ['告白'], palette: 'pink',
  },
  {
    id: 'thank_nurses', customer: '林太太', who: '剛出院的客人', tint: '#9a8fb8',
    text: '住院時護理師們很照顧我，想送一束花謝謝她們。不用太誇張，看了心情好就好。',
    intents: ['感謝'], palette: 'any',
  },
  {
    id: 'wedding_friend', customer: '小雨', who: '上班族', tint: '#8fb39a',
    text: '最好的朋友下個月要結婚了，想送她一束清新的白綠色花束，祝她幸福。',
    intents: ['祝福'], palette: 'whiteGreen',
  },
  {
    id: 'miss_daughter', customer: '王先生', who: '爸爸', tint: '#7d93b5',
    text: '女兒去國外唸書了。她最喜歡藍色，想送她一束花的照片，告訴她家裡很想她。',
    intents: ['思念'], palette: 'bluePurple',
  },
  {
    id: 'exam_roommate', customer: 'Léa', who: '交換學生', tint: '#d9a35f',
    text: '室友明天有很重要的考試，我想送她一束暖暖的花，給她一點力量。',
    intents: ['鼓勵'], palette: 'warm',
  },
  {
    id: 'visit_hospital', customer: '陳奶奶', who: '老顧客', tint: '#b59a82',
    text: '要去醫院探望老朋友，希望他早日康復。探病的花要注意什麼，就麻煩你了。',
    intents: ['鼓勵', '祝福'], palette: 'any', occasion: '探病',
  },
  {
    id: 'sorry_gf', customer: '阿凱', who: '工程師', tint: '#8a9aa6',
    text: '昨天跟女朋友吵架，是我說錯話了。想好好道歉，花不要太張揚。',
    intents: ['道歉'], palette: 'any',
  },
  {
    id: 'office_anniversary', customer: '美玲', who: '公司秘書', tint: '#d4a24c',
    text: '公司十週年慶，想在櫃台擺一束熱鬧又大方的花。',
    intents: ['慶祝'], palette: 'warm',
  },
  {
    id: 'tenth_anniversary', customer: '周先生', who: '結婚十年', tint: '#b37b86',
    text: '結婚十週年了，想謝謝老婆一直陪著我，也想再跟她告白一次。',
    intents: ['告白', '感謝'], palette: 'pink',
  },
  {
    id: 'thank_teacher', customer: '小安', who: '研究生', tint: '#86a98c',
    text: '終於畢業了！想送花給指導老師，謝謝她這兩年的照顧。',
    intents: ['感謝'], palette: 'whiteGreen',
  },
  {
    id: 'first_date', customer: 'Marc', who: '咖啡師', tint: '#a2876a',
    text: '今晚是第一次約會。不想太誇張嚇到她，但想讓她感受到我的心意。',
    intents: ['告白'], palette: 'any',
  },
  {
    id: 'mom_birthday', customer: '黃小姐', who: '在外地工作', tint: '#d39aa6',
    text: '媽媽生日，我在外地回不去。請幫我送一束花回家，告訴她我很想她。',
    intents: ['思念', '祝福'], palette: 'pink',
  },
  {
    id: 'grandson_university', customer: '阿嬤', who: '開心的阿嬤', tint: '#c9a16e',
    text: '孫子考上大學了！想送他一束有朝氣的花，祝他新生活順順利利。',
    intents: ['祝福', '鼓勵'], palette: 'warm',
  },
  {
    id: 'colleague_transfer', customer: '林醫師', who: '醫師', tint: '#7f9fb0',
    text: '同事要調到新的醫院了，有點緊張。想送她一束花，替她打氣。',
    intents: ['鼓勵'], palette: 'bluePurple',
  },
  {
    id: 'friend_moving', customer: '小米', who: '高中生', tint: '#9c8fc4',
    text: '好朋友要搬家了，前幾天我們還鬧得不太愉快……想跟她說對不起，也說我會想她。',
    intents: ['道歉', '思念'], palette: 'bluePurple',
  },
  {
    id: 'neighbor_cat', customer: '張先生', who: '樓下鄰居', tint: '#c49a63',
    text: '出差兩個禮拜，都是隔壁太太幫我餵貓。想送一束花謝謝她。',
    intents: ['感謝'], palette: 'warm',
  },
  {
    id: 'sister_bakery', customer: '雅婷', who: '妹妹', tint: '#d6929c',
    text: '姊姊開了自己的甜點店！想送一束花慶祝開幕，祝她生意興隆。',
    intents: ['慶祝', '祝福'], palette: 'pink',
  },
  {
    id: 'blue_love', customer: 'Sophie', who: '插畫家', tint: '#6f8fc2',
    text: '我喜歡的人最愛藍色。想送她一束藍紫色的花，讓她知道我在意她。',
    intents: ['告白'], palette: 'bluePurple',
  },
  {
    id: 'late_wife', customer: '吳伯伯', who: '退休老師', tint: '#8f9f8a',
    text: '想帶一束花去看看老伴。她生前最喜歡素雅的花，白色、綠色那種。',
    intents: ['思念'], palette: 'whiteGreen',
  },
  {
    id: 'friend_injured', customer: '小葵', who: '舞蹈社社長', tint: '#d8a07c',
    text: '社團的學妹扭傷腳住院了，想送花去病房讓她開心一點，早點回來跳舞。',
    intents: ['鼓勵', '祝福'], palette: 'any', occasion: '探病',
  },
];

export const ORDER_BY_ID: Record<string, OrderDef> = Object.fromEntries(ORDERS.map((o) => [o.id, o]));
