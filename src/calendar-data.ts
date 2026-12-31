// G.O.Ms. 613, Public (Miscellaneous), 6 October 2026, Gazette Extraordinary 437.
export const holidaySource = {
  url:'https://www.stationeryprinting.tn.gov.in/extraordinary/2026/437_Ex_II_1_2026.pdf',
  name:'Tamil Nadu Government Gazette · G.O.Ms. 613',
  jurisdiction:'Tamil Nadu, India',version:'2026-10-06',
}
export const tamilSource = {url:'https://daytamilcalendar.com/daily-calendar/2027/',name:'Chennai Tamil calendar · 2027',version:'2027 Chennai civil dates'}
export const festivalSource = {url:'https://www.drikpanchang.com/tamil/tamil-calendar.html?geoname-id=1264527&year=2027',name:'Chennai Tamil festival calendar'}
const holidays = [
  ['01-01','New Year’s Day'],['01-15','Pongal'],['01-16','Thiruvalluvar Day'],['01-17','Uzhavar Thirunal'],
  ['01-22','Thai Poosam'],['01-26','Republic Day'],['03-10','Eid al-Fitr'],['03-26','Good Friday'],
  ['04-01','Annual bank account closing','bank'],['04-07','Telugu New Year'],['04-14','Tamil New Year'],
  ['04-14','Ambedkar Jayanti'],['04-19','Mahavir Jayanti'],['05-01','May Day'],['05-17','Bakrid'],
  ['06-15','Muharram'],['08-15','Independence Day'],['08-15','Milad-un-Nabi'],['08-25','Krishna Jayanthi'],
  ['09-04','Vinayakar Chathurthi'],['10-02','Gandhi Jayanti'],['10-08','Ayutha Pooja'],
  ['10-09','Vijaya Dasami'],['10-28','Deepavali'],['12-25','Christmas'],
] as const
const festivals = [['01-14','Bhogi'],['04-20','Chitra Pournami'],['08-03','Aadi Perukku'],['09-12','Onam']] as const
export type Occasion = {kind:'holiday'|'bank'|'observance'; label:string}
export function occasions(date:string):Occasion[] {
  const monthDay=date.slice(5)
  const records:Occasion[]=[]
  for(const [day,label,type] of holidays) if(day===monthDay) records.push({kind:type??'holiday',label})
  for(const [day,label] of festivals) if(day===monthDay) records.push({kind:'observance',label})
  return records
}

// Only month transitions are stored. Dates between transitions advance by one civil day.
export const tamilStarts = [
  ['2026-12-16','மார்கழி'],['2027-01-15','தை'],['2027-02-13','மாசி'],['2027-03-15','பங்குனி'],
  ['2027-04-14','சித்திரை'],['2027-05-15','வைகாசி'],['2027-06-16','ஆனி'],['2027-07-17','ஆடி'],
  ['2027-08-18','ஆவணி'],['2027-09-18','புரட்டாசி'],['2027-10-18','ஐப்பசி'],
  ['2027-11-17','கார்த்திகை'],['2027-12-17','மார்கழி'],
] as const
export const defaultAccents=['#7b9cbd','#a78db8','#7ca995','#cf957f','#859c62','#76a5c4','#599e9d','#ce817a','#a48973','#ba8d4f','#956f96','#668bb2'] as const
