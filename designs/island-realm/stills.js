// The still pictures, drawn by make-stills.mjs. Only the ones a page shows are loaded.
import top from './stills/top.webp'
import top_tall from './stills/top-tall.webp'
import top_quiet from './stills/top-quiet.webp'
import top_quiet_tall from './stills/top-quiet-tall.webp'
import cottage from './stills/cottage.webp'
import desk from './stills/desk.webp'
import lighthouse from './stills/lighthouse.webp'
import workshop from './stills/workshop.webp'
import gate from './stills/gate.webp'
import market_1 from './stills/market-1.webp'
import market_2 from './stills/market-2.webp'
import market_3 from './stills/market-3.webp'
import market_4 from './stills/market-4.webp'
import market_5 from './stills/market-5.webp'
import market_6 from './stills/market-6.webp'
import market_7 from './stills/market-7.webp'
import market_8 from './stills/market-8.webp'
import building_clinic from './stills/building-clinic.webp'
import building_school from './stills/building-school.webp'
import building_cafe from './stills/building-cafe.webp'
import building_greenhouse from './stills/building-greenhouse.webp'
import building_farm from './stills/building-farm.webp'
import building_ship from './stills/building-ship.webp'
import building_station from './stills/building-station.webp'
import building_theatre from './stills/building-theatre.webp'
import building_library from './stills/building-library.webp'
import building_lab from './stills/building-lab.webp'
import building_factory from './stills/building-factory.webp'
import building_shop from './stills/building-shop.webp'
import building_studio from './stills/building-studio.webp'
import building_office from './stills/building-office.webp'
import hobby_swim from './stills/hobby-swim.webp'
import hobby_garden from './stills/hobby-garden.webp'
import hobby_tent from './stills/hobby-tent.webp'
import hobby_bicycle from './stills/hobby-bicycle.webp'
import hobby_music from './stills/hobby-music.webp'
import hobby_easel from './stills/hobby-easel.webp'
import hobby_telescope from './stills/hobby-telescope.webp'
import hobby_camera from './stills/hobby-camera.webp'
import hobby_games from './stills/hobby-games.webp'
import hobby_ball from './stills/hobby-ball.webp'
import hobby_stove from './stills/hobby-stove.webp'
import hobby_books from './stills/hobby-books.webp'
import hobby_maps from './stills/hobby-maps.webp'
import hobby_bench from './stills/hobby-bench.webp'

const BUILDING = {
  clinic: [building_clinic, 'A white clinic with a wide door.'],
  school: [building_school, 'A small school with a bell tower.'],
  cafe: [building_cafe, 'A café with loaves on the sill and two parasols outside.'],
  greenhouse: [building_greenhouse, 'A greenhouse with planted beds in front.'],
  farm: [building_farm, 'A barn with a silo and hay bales.'],
  ship: [building_ship, 'A ship hauled out for the winter, a ladder against its side.'],
  station: [building_station, 'A railway station with a clock tower and one carriage.'],
  theatre: [building_theatre, 'A theatre with columns and a row of bulbs.'],
  library: [building_library, 'A library with steps shaped like books.'],
  lab: [building_lab, 'A round observatory with its telescope out.'],
  factory: [building_factory, 'A workshop hall with a saw-tooth roof and a tall chimney.'],
  shop: [building_shop, 'A shop with a striped awning.'],
  studio: [building_studio, 'A steep-roofed studio with a drawing board outside.'],
  office: [building_office, 'A three-storey brick office.'],
}
const HOBBY = {
  swim: [hobby_swim, 'A clearing with a striped bathing hut with a life ring.'],
  garden: [hobby_garden, 'A clearing with vegetable beds and a small shed.'],
  tent: [hobby_tent, 'A clearing with a tent beside a camp fire.'],
  bicycle: [hobby_bicycle, 'A clearing with a red bicycle leaning on a rail.'],
  music: [hobby_music, 'A clearing with a small bandstand with a guitar and a drum.'],
  easel: [hobby_easel, 'A clearing with an easel with a painting on it.'],
  telescope: [hobby_telescope, 'A clearing with a telescope on a wooden deck.'],
  camera: [hobby_camera, 'A clearing with an old plate camera in front of a painted backdrop.'],
  games: [hobby_games, 'A clearing with a chess table with three stools.'],
  ball: [hobby_ball, 'A clearing with a goal, a ball and a corner flag.'],
  stove: [hobby_stove, 'A clearing with a round oven with a fire in it.'],
  books: [hobby_books, 'A clearing with a bookshelf and an armchair in the open air.'],
  maps: [hobby_maps, 'A clearing with a map on a table beside a signpost.'],
  bench: [hobby_bench, 'A clearing with a bench under a lamp.'],
}
const MARKET = [market_1, market_2, market_3, market_4, market_5, market_6, market_7, market_8]

// [picture, what it shows]
export function stillOf(place) {
  switch (place.kind) {
    case 'cottage': return [cottage, 'A small house with a red roof beside the footpath, a figure in a bright coat outside it.']
    case 'desk': return [desk, 'A desk under a big tree, with books, a globe and a slate.']
    case 'work': return BUILDING[place.building]
    case 'outside': return HOBBY[place.hobby]
    case 'side': return [lighthouse, 'A striped lighthouse at dusk, its lamp lit.']
    case 'skills': return [workshop, 'An open workshop with tools on the wall and a wooden boat on trestles in the yard.']
    case 'projects': return [MARKET[Math.min(MARKET.length, place.projects.length) - 1], 'A market square after dark, seen past a lookout tower, its stalls lit.']
    default: return [gate, 'A stone gate at night with its lamps lit, open to the sea.']
  }
}

// The whole island: [wide picture, tall picture]. A short walk gets a quieter one.
export const posterOf = (places) => (places.length > 4 ? [top, top_tall] : [top_quiet, top_quiet_tall])
