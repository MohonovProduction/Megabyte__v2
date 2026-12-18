import assert from 'node:assert/strict'
import { test } from 'node:test'
import { typographText, typographyEdits } from '../src/utils/textTypography.ts'

test('binds Russian function words across line breaks and after punctuation', () => {
  assert.equal(typographText('В  городе, на\nлекции и в метро'), 'В\u00a0городе, на\u00a0лекции и\u00a0в\u00a0метро')
  assert.equal(typographText('Из-за угла — к выходу, а потом по домам'), 'Из-за\u00a0угла — к\u00a0выходу, а\u00a0потом по\u00a0домам')
  assert.equal(typographText('От, до; со?'), 'От, до; со?')
})

test('normalizes paired quotes, preserving nesting and apostrophes', () => {
  assert.equal(typographText('"Поездка в Петербург"'), '«Поездка в\u00a0Петербург»')
  assert.equal(typographText('“Он сказал «Привет».”'), '«Он сказал „Привет“.»')
  assert.equal(typographText('"Он сказал "Привет""'), '«Он сказал „Привет“»')
  assert.equal(typographText("Издатель 'Мегабайт' и O’Reilly"), 'Издатель «Мегабайт» и\u00a0O’Reilly')
  assert.equal(typographText('Дисплей 14" и одиночная "кавычка'), 'Дисплей 14" и\u00a0одиночная "кавычка')
})

test('preserves visible URLs and glues numeric units without guessing new spacing', () => {
  const url = 'https://mbradio.ru/search?q=%D0%92+%D0%BD%D0%B0%D1%81&x=10'
  assert.equal(typographText('Ссылка на ' + url), 'Ссылка на\u00a0' + url)
  assert.equal(typographText('5  кг, 10 мин, 20 °C, 16 px, 25% и 100 ₽'), '5\u00a0кг, 10\u00a0мин, 20\u00a0°C, 16\u00a0px, 25% и\u00a0100\u00a0₽')
})

test('is idempotent and produces descending offsets for split markup', () => {
  const original = 'Сказал "в редакции"'
  assert.deepEqual(typographyEdits(original).map(edit => edit.start), [18, 9, 7])
  const first = typographText(original)
  assert.equal(typographText(first), first)
  assert.equal(typographText('«Он сказал „Привет“»'), '«Он сказал „Привет“»')
})
