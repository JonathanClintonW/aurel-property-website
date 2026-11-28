import { LOBBY_H, ROOF_ELEVATION } from '../architecture/constants';
import type { Amenity } from './types';

const R = ROOF_ELEVATION;

export const AMENITIES: Amenity[] = [
  {
    id: 'pool',
    name: 'Rooftop Infinity Pool',
    location: 'Sky Deck · Level R',
    level: 'R',
    summary: 'A 24-metre heated infinity edge suspended 75 metres above the bay.',
    description:
      'The Sky Deck crowns the tower with a 24-metre infinity pool whose southern edge dissolves into the bay. Teak decking, shaded cabanas and a slatted pergola frame sunset swims, while the garden terraces behind offer quieter corners.',
    details: ['24 m heated infinity edge', 'Shaded cabanas and day beds', 'Pergola lounge with outdoor kitchen', 'Rooftop herb and olive garden'],
    hours: '6:00 – 22:00',
    hotspot: [0, R + 1.2, 6],
    camera: { position: [30, R + 16, 38], target: [0, R + 0.5, 3] },
    hasModel: true,
  },
  {
    id: 'lobby',
    name: 'Garden Lobby',
    location: 'Ground · Level G',
    level: 'G',
    summary: 'A double-height arrival hall in travertine, oak and bronze.',
    description:
      'Arrival is a 6.4-metre glass hall that opens onto the entrance garden. A sculpted travertine reception, a library wall in smoked oak and a 24-hour concierge set the tone for everything above.',
    details: ['24-hour concierge and security', 'Double-height glazed hall', 'Parcel and cold-storage room', 'Covered drop-off canopy'],
    hours: '24 hours',
    hotspot: [0, 3.2, 12.5],
    camera: { position: [9, 4.2, 44], target: [0, 3.4, 6] },
    hasModel: true,
  },
  {
    id: 'lounge',
    name: 'Private Lounge',
    location: 'West Pavilion · Level G',
    level: 'G',
    summary: 'A residents-only lounge and private dining room beside the garden.',
    description:
      'The west pavilion holds a residents’ lounge with a fireplace, a bar and a private dining room for twelve that can be booked for evenings. Full-height glazing slides open to the lawn.',
    details: ['Fireplace lounge and bar', 'Private dining for 12', 'Catering kitchen', 'Garden terrace'],
    hours: '7:00 – 23:00',
    hotspot: [-27, 2.6, 3.5],
    camera: { position: [-52, 12, 34], target: [-27, 2.2, 2] },
    hasModel: true,
  },
  {
    id: 'cowork',
    name: 'Co-working Studio',
    location: 'West Pavilion · Level G',
    level: 'G',
    summary: 'Quiet desks, two meeting rooms and a phone booth gallery.',
    description:
      'A daylit studio with oak workbenches, two bookable meeting rooms with displays and acoustic phone booths, so working from home never means working at the kitchen table.',
    details: ['18 desks with task lighting', '2 bookable meeting rooms', '4 acoustic phone booths', 'Fibre connectivity throughout'],
    hours: '24 hours',
    hotspot: [-27, 2.6, -5.5],
    camera: { position: [-54, 14, -32], target: [-27, 2.2, -5] },
    hasModel: true,
  },
  {
    id: 'fitness',
    name: 'Fitness Centre',
    location: 'East Pavilion · Level G',
    level: 'G',
    summary: 'A garden-facing gym with cardio, strength and a studio.',
    description:
      'Cardio and strength floors look straight into the east garden, with a separate studio for yoga and Pilates and a personal training corner. Changing rooms connect directly to the spa.',
    details: ['Cardio and free-weights floor', 'Yoga and Pilates studio', 'Personal training', 'Changing rooms with lockers'],
    hours: '5:00 – 23:00',
    hotspot: [27, 2.6, 3.5],
    camera: { position: [52, 12, 34], target: [27, 2.2, 2] },
    hasModel: true,
  },
  {
    id: 'spa',
    name: 'Wellness & Spa',
    location: 'East Pavilion · Level G',
    level: 'G',
    summary: 'Sauna, steam, cold plunge and two treatment rooms.',
    description:
      'A calm sequence of sauna, steam room, cold plunge and relaxation lounge, with two treatment rooms that residents can book for massage and therapies.',
    details: ['Finnish sauna and steam room', 'Cold plunge pool', 'Two treatment rooms', 'Relaxation lounge'],
    hours: '6:00 – 22:00',
    hotspot: [27, 2.6, -5.5],
    camera: { position: [54, 14, -32], target: [27, 2.2, -5] },
    hasModel: true,
  },
  {
    id: 'garden',
    name: 'Landscaped Gardens',
    location: 'Grounds',
    level: 'Site',
    summary: 'A hectare of gardens, a reflecting pool and shaded seating.',
    description:
      'The tower stands in nearly a hectare of planted gardens: an entrance court with a reflecting pool, a grove of shade trees, quiet seating terraces and walking paths that lead down to the waterfront promenade.',
    details: ['Entrance reflecting pool', 'Shade-tree grove and lawns', 'Outdoor seating terraces', 'Direct path to the promenade'],
    hours: 'Dawn to dusk',
    hotspot: [0, 0.8, 38],
    camera: { position: [34, 26, 84], target: [0, 0, 34] },
    hasModel: true,
  },
  {
    id: 'playground',
    name: 'Children’s Playground',
    location: 'West Garden',
    level: 'Site',
    summary: 'A shaded play garden with soft surfacing and seating for parents.',
    description:
      'Set in the west garden away from the drive, the play garden has a climbing tower, slide, swings and soft surfacing, ringed by benches and trees for shade.',
    details: ['Climbing tower and slide', 'Swings and sand play', 'Soft safety surfacing', 'Shaded parent seating'],
    hours: '7:00 – 20:00',
    hotspot: [-46, 1.2, 38],
    camera: { position: [-14, 18, 76], target: [-46, 0, 36] },
    hasModel: true,
  },
  {
    id: 'parking',
    name: 'Private Parking',
    location: 'Basement · Level B1',
    level: 'B1',
    summary: 'Secure basement parking with EV charging and a car wash bay.',
    description:
      'A gated ramp from Harbour Lane leads to secure basement parking: two spaces per residence (three for penthouses), EV charging at every bay, a car wash bay and direct lift access to each level.',
    details: ['2 spaces per residence, 3 for penthouses', 'EV charging at every bay', 'Car wash and detailing bay', 'Direct lift access'],
    hours: '24 hours',
    hotspot: [54, 0.6, -30],
    camera: { position: [84, 20, 0], target: [52, -1, -30] },
    hasModel: true,
  },
];

export const LOBBY_CEILING = LOBBY_H;
