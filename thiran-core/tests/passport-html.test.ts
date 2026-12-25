import {it,expect} from 'vitest';
import {extractPassportPayload} from '../src/learning/passport-html';
it('extracts inert passport data without processing surrounding HTML or URLs',()=>{const data='{"version":1}';expect(extractPassportPayload(`<img src="https://invalid.example/photo"><script type='application/json' id='thiran-learning-passport'>${data}</script><iframe src="https://invalid.example"></iframe>`)).toBe(data);});
it('rejects absent, ambiguous and oversized passport payloads',()=>{const block='<script id="thiran-learning-passport" type="application/json">{}</script>';expect(()=>extractPassportPayload('<script>{}</script>')).toThrow();expect(()=>extractPassportPayload(block+block)).toThrow();expect(()=>extractPassportPayload('x'.repeat(2500001))).toThrow();});
