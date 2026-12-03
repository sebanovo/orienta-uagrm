// Material Symbols Outlined: solo se empaquetan los íconos listados aquí.
import i360 from "@material-symbols/svg-400/outlined/360.svg";
import accessible from "@material-symbols/svg-400/outlined/accessible.svg";
import add from "@material-symbols/svg-400/outlined/add.svg";
import apartment from "@material-symbols/svg-400/outlined/apartment.svg";
import architecture from "@material-symbols/svg-400/outlined/architecture.svg";
import arrowBack from "@material-symbols/svg-400/outlined/arrow_back.svg";
import arrowForward from "@material-symbols/svg-400/outlined/arrow_forward.svg";
import arrowUpward from "@material-symbols/svg-400/outlined/arrow_upward.svg";
import checkCircle from "@material-symbols/svg-400/outlined/check_circle.svg";
import close from "@material-symbols/svg-400/outlined/close.svg";
import directions from "@material-symbols/svg-400/outlined/directions.svg";
import directionsCar from "@material-symbols/svg-400/outlined/directions_car.svg";
import directionsWalk from "@material-symbols/svg-400/outlined/directions_walk.svg";
import domain from "@material-symbols/svg-400/outlined/domain.svg";
import explore from "@material-symbols/svg-400/outlined/explore.svg";
import flag from "@material-symbols/svg-400/outlined/flag.svg";
import groups from "@material-symbols/svg-400/outlined/groups.svg";
import info from "@material-symbols/svg-400/outlined/info.svg";
import layers from "@material-symbols/svg-400/outlined/layers.svg";
import localParking from "@material-symbols/svg-400/outlined/local_parking.svg";
import locationOn from "@material-symbols/svg-400/outlined/location_on.svg";
import lock from "@material-symbols/svg-400/outlined/lock.svg";
import login from "@material-symbols/svg-400/outlined/login.svg";
import logout from "@material-symbols/svg-400/outlined/logout.svg";
import mail from "@material-symbols/svg-400/outlined/mail.svg";
import map from "@material-symbols/svg-400/outlined/map.svg";
import medicalServices from "@material-symbols/svg-400/outlined/medical_services.svg";
import menu from "@material-symbols/svg-400/outlined/menu.svg";
import menuBook from "@material-symbols/svg-400/outlined/menu_book.svg";
import mic from "@material-symbols/svg-400/outlined/mic.svg";
import micOff from "@material-symbols/svg-400/outlined/mic_off.svg";
import myLocation from "@material-symbols/svg-400/outlined/my_location.svg";
import nearMe from "@material-symbols/svg-400/outlined/near_me.svg";
import pinDrop from "@material-symbols/svg-400/outlined/pin_drop.svg";
import progressActivity from "@material-symbols/svg-400/outlined/progress_activity.svg";
import remove from "@material-symbols/svg-400/outlined/remove.svg";
import restaurant from "@material-symbols/svg-400/outlined/restaurant.svg";
import schedule from "@material-symbols/svg-400/outlined/schedule.svg";
import school from "@material-symbols/svg-400/outlined/school.svg";
import science from "@material-symbols/svg-400/outlined/science.svg";
import search from "@material-symbols/svg-400/outlined/search.svg";
import squareFoot from "@material-symbols/svg-400/outlined/square_foot.svg";
import straight from "@material-symbols/svg-400/outlined/straight.svg";
import tripOrigin from "@material-symbols/svg-400/outlined/trip_origin.svg";
import turnLeft from "@material-symbols/svg-400/outlined/turn_left.svg";
import turnRight from "@material-symbols/svg-400/outlined/turn_right.svg";
import visibility from "@material-symbols/svg-400/outlined/visibility.svg";
import visibilityOff from "@material-symbols/svg-400/outlined/visibility_off.svg";
import volumeOff from "@material-symbols/svg-400/outlined/volume_off.svg";
import volumeUp from "@material-symbols/svg-400/outlined/volume_up.svg";

export const ICONOS = {
  "360": i360,
  accessible,
  add,
  apartment,
  architecture,
  arrow_back: arrowBack,
  arrow_forward: arrowForward,
  arrow_upward: arrowUpward,
  check_circle: checkCircle,
  close,
  directions,
  directions_car: directionsCar,
  directions_walk: directionsWalk,
  domain,
  explore,
  flag,
  groups,
  info,
  layers,
  local_parking: localParking,
  location_on: locationOn,
  lock,
  login,
  logout,
  mail,
  map,
  medical_services: medicalServices,
  menu,
  menu_book: menuBook,
  mic,
  mic_off: micOff,
  my_location: myLocation,
  near_me: nearMe,
  pin_drop: pinDrop,
  progress_activity: progressActivity,
  remove,
  restaurant,
  schedule,
  school,
  science,
  search,
  square_foot: squareFoot,
  straight,
  trip_origin: tripOrigin,
  turn_left: turnLeft,
  turn_right: turnRight,
  visibility,
  visibility_off: visibilityOff,
  volume_off: volumeOff,
  volume_up: volumeUp,
} as const;

export type IconName = keyof typeof ICONOS;
