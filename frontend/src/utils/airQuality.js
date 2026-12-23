const ADC_MAX = 4095;
const SUPPLY_VOLTAGE = 3.3;
const LOAD_RESISTANCE_KOHM = 10;
const SENSOR_BASELINE_KOHM = 76.63;
const CO2_CURVE_A = 116.6020682;
const CO2_CURVE_B = -2.769034857;

const isRawMq135 = (reading) => /mq135|adc/i.test(`${reading?.metric || ''} ${reading?.unit || ''}`);

export const airQualityToPpm = (reading) => {
  if (!reading || !isRawMq135(reading)) return reading;

  const adc = Number(reading.value);
  if (!Number.isFinite(adc) || adc <= 0 || adc >= ADC_MAX) return reading;

  const voltage = (adc / ADC_MAX) * SUPPLY_VOLTAGE;
  const sensorResistance = LOAD_RESISTANCE_KOHM * ((SUPPLY_VOLTAGE - voltage) / voltage);
  const ppm = CO2_CURVE_A * ((sensorResistance / SENSOR_BASELINE_KOHM) ** CO2_CURVE_B);

  if (!Number.isFinite(ppm)) return reading;
  return {
    ...reading,
    value: Math.round(ppm * 10) / 10,
    metric: 'MQ135_CO2',
    unit: 'ppm',
  };
};

export const displayAirQuality = (reading) => airQualityToPpm(reading);
