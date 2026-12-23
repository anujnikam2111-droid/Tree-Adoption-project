export const isValidFirestoreId = (value) => (
  typeof value === 'string'
  && value.length > 0
  && value.length <= 1500
  && value !== '.'
  && value !== '..'
  && !value.includes('/')
  && !/^__.*__$/.test(value)
);
