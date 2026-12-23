export interface CityData {
  code: string
  name: string
  children?: CityData[]
}
