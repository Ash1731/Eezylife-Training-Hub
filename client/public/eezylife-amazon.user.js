// ==UserScript==
// @name         Eezylife Amazon.in Seller Audit
// @namespace    https://eezylife-training-hub.vercel.app
// @version      2.0.47
// @description  Free company-only SellerApp-style Amazon.in audit suite (LQI, Keywords, Profit & GST INR, Delivery Timelines & Eezylife Hub Sync). Auto-updates from Eezylife Systems.
// @author       Eezylife
// @match        https://www.amazon.in/*
// @match        https://eezylife-training-hub.vercel.app/*
// @match        http://localhost:5173/*
// @grant        GM_addStyle
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_deleteValue
// @grant        GM_xmlhttpRequest
// @grant        GM_registerMenuCommand
// @connect      eezylife-training-hub.onrender.com
// @connect      eezylife-training-hub.vercel.app
// @updateURL    https://eezylife-training-hub.vercel.app/eezylife-amazon.user.js
// @downloadURL  https://eezylife-training-hub.vercel.app/eezylife-amazon.user.js
// @run-at       document-idle
// ==/UserScript==

(function () {
  'use strict';

  const API_ORIGIN = 'https://eezylife-training-hub.onrender.com';
  const API_BASE = API_ORIGIN + '/api';
  const LOGO_DATA_URI = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAJAAAAA9CAYAAABCxOCIAAAQAElEQVR4AexdCXxVxdU/c18WJOz7vgnIkoCQvICoBVu1Kmqte9VaW6oJ4IK2trS1BbXVVtuqVEiCtXxfrWKxi2urokVFtrwgkJcgKLKpICB72JK8O9//f1/uzX0v7yVvCcpXXn5z7sycM+fcmTNnzsydO/fFENff2Nn+od4S/w/yi/wzYwVvsf+HY57wd3WJsZK5Jf5TvSXl02OVw3Le4op7cksq+1gC6i6j/rCuB+9BeryQV+K/m/x1oiSvyD/BW1I5HfIWEcYVbehi0xh751aeDvxLgB2AKm+Rf8mYOWvGkuaG/Dnll6Guj3iLy9fnFZdf5KbllpTngDYlt2R9Jzc+nvSox9f2xb0fg/y5+XNXD3bzsj1o1wxvsf9VlHkrVsgv8T+Ziz5xyzrjj5UdgC+OVYZVrti/CPf+iWitKMsxICov4JG1ouW3IM2IFSDkYTMg/0LsBBqBoQWy1IOxymE5EX2/oU3fVQsWeGxhaek1K5B+mPR4QWl5CPyvgd8KaPH1os0HkZlAqDGOzkEcDFSIaS5A5mIADStLlIwzDePtMcVrBwHnBG2oO1DXaSJqsBL1ind25emCv7FFq/oZWpWDNtvQ1RUT5m1qAXTcIS3N/CnufbuIulm058fi+kvLqJmltMwUka+jzPhYQWv5ntJqCvicUFNrzge+IFYZVjkR6u4Bb4n/JsGfY0Ba6zORTygokZBRogJChWZIYn9dNlQN7EDW0+etaoe4FyCZMHzY7MpWlgClQmVp8zQLjwtGV39EIYaCPENGQAW+wwTBW1z5NcRUIqJg0KrWytdK2tlBjHXterD6wDArFffF9Nos6OBQGVqG2rR4Y0NJSJ+g386KV4ZdXmuDfSOGjVCinVFv42KMD5pK7nOXNTwBR64bH0P6sIj6+arvjd4l+Fv93VH70MjJ8IpvxwzgCwla/3nt1OFVFk7pfVbsXFQXJ5lmdHTSYQmlVU8bBT05aRsnHoV6CwZoqA4N5UlIp1opN1+ahP5lhmS1LI1FN6j33wKiHg7hFXHfh6R3YpGlRZ5Xppov+HM6WmmwAlEf9HhfYY6KAdqUFeSEV6xeDFNK7ohBDu+V5SvM/iVZbCgtzCn2Tc6ZEAtgVPze5quLK45l6al1acwsao+TDia65BdVfpVJpQKfM44IWj628VBTAwNSSjZadCXKiusuOgBKXTqeqGFfROX+EHo5E9CkfkoLR1y1smD41qiSRN7yFeaMj0VWWWHON31Th39GWY4BwaqcNAmegLK8ANPJgpLgCE1WTmP8XGwqw3zKVWaPBOSi8htHHrJxWum9dtqOtTItgy29eeQmDCGfjXfF1R6p+ZMrj/WPK8dkbZ0BMf3FQiDJ2ymHX0utk44jEWI0cfCdUEXHzPqwjWjPK6hUGwCDqbVc4Zua43gOIj2GYJGsjjLtgjPyS8qvYr42s2aiFvUcDImD5xC0+64Y6qzlk0dtJj2vuAL8EvrEqWSpb8qIoAdioS8UdLIGlHRtEzagpO/cTAKuwhNbIOPo8zCYgS6Rd5VNznnLlbeSK27O4RPS41bGddFaLfAWlU8/tjVzf1lh9tVw413gzlth+jzbd0u2b8wTa3rl4zFYibYMzcWKaVF+Z+chBzZn55KKdSzcWCt96f3nVAAtN92VDqQbDs2NTyStzdC1QSIyovFs2jP0EdT9HBf9r+j8x1z5kGRtrYcGtCMEyYxSD2Z1M5flFZX/wVvsvzwPe0YEb3HFXDNgrNJ4DGaxEND6GdzrHyG4LzCjdMhiO5E7x2SojQmObiSm+ay3yB95o6rY/5fwTanGbiJKT48mK7/Y/4p3bvm5jfJHIeaVlN8C47nNJmslK/dWt3AeuW28O15167AtSmmHx01DerRS6lbEf1dKFhHgYm5GPsKmoF7lSVPW+gl0K0BuSIcoD8zOosR7iZVP94+mVwuPfvLOKR8Qy93R1rEWT5Q+Rz89NGxBZcg2AOVGNyCRbPiNyBtVItcbWhZHEkihEWBANFnQ+EViqhfPmlPePgJfVBSMbjxGoGsjUHZp8Vyy4fZBx6Iy1RFKC0Y8h86+ui6bSLTQVNUTl9+c876bWYlqTJ/uos2VTo+mVwuPfsIa7p5YboZ+aGXxKInY56DfnbXHvD1cVjIN7njK3iOQGy4SeVMpXOMJp1Sb6THXxRpVpvonbmDvY1SLR01cWTBsO3AxBZcRLY+JwSmk5mZltrp0ZUFezPdyWBNIwKuG6BKajazzqLLBEZUWHwF+MXwbRBrrtHWiJeIGHlqEVxfqSiixJsYqbI0mC/wLtVbfKr116G6kmwy5JWUtxVB84nI8llLqFi52m2QOK0AjwhrmDN5fRL0qjf6puYap83yF2QVvfbd/+JNco5zNSURdTZe8mqh6Zd+JPC2meb+rfBNJtTiaPKXlXjxgzAsXENWADPFciqeRiBtUeDqZCEW+FC7MzoePGqwjZkaT5SvMOb9scvazNm9TsaEzudczpL6cnl1akP2/9fn4U7y/rzD7QqWEshsI4HQHesGKKSNWNiB+4Qhot/6eG6PqlZuvhTk3NLHFAF9gC1Nvoo1fiSavdHLOTIEi7NJ27BgQ/KKTJlEFAuFb6EQnBBg19RVNSEKQCS/wOAdfHszxqhb367Cu4cYeSQmAaZoR93NMU3FfKAGJzc8CI3fpErnkblHf53gZmoioegGJcEfhURqO0EUzjOQXl2NKKs6B1EdssVDdFlOlX/7c1Vd/6Ztpdp3+H8bOdAi/5qTjacdxMaDwCmhtJtXJY4rXDsLW8t8h167v0YDoS1YWnBb9/RUKp0KTGrD12WTBaAXqBWCbNVqhZPFKjIQNiI/3ppivi4i9aIY9GtesLBjhB+6ECnC8IaNYmWazLQOOU0OxcglKVqJOCabiuzoGpE3sF7t4TY/MzS/yN3ky0Vvs/2FuydruLlZs6xie0Ly+PUZZP8ktWTPazXvMMJ7DIryfC7fbUOboWOTlFVVcO3DWh6HHH1yCjndSi1oK/ehGIAAadr8rEj6LlWQbdD2/Pht18TW2mUhaXrH/nyh3w4SZi6zB4RhQvaBgCpLPwrw4oylA6YcNs7ZMsFJG2gqGCigrUXfBmii3KTmko/gDhjZelpnaqpe3uPICEc0DXCA5oRPLxgJ4aJjfPuPoCnfdHCnHIaEk7rUe2zkW9XwxtDrK8djQnZNmGbg4Z+tEKx1CIz1OgLgQjjyJspFo45XIZSLy1OFuna9DLGwAY1FKbbMSiVyUag0BsLkgc0A8yWyydc3tvtLyYFrrg0GJSV0HyL2CdiclIyZm9EZj520al1E3aFhIKcFLX6YIajWvNihTFjpp7S5nY+OK18VV2lXY1KY15TkGdKgDRr5Wz+BJJ+LmYSP4NyD3JoATVt4ybIlW6s5GeKLfQ9Rt9gYl9meWwAPNgOAPRUt0Hh2dhtE9SWZC7XL8/zzVLVbgLvPiarfoV1HH28RVx9pa40ERmQM5s7AR+BuknWAax36BzGNKyZ/StcltDWQTC1ijkf+vuE9cuoWn+HN6ugdLCxHHgNZePbzaNzn7eh83oOKD83yFOaFvpKGRsoLsRxOQNcFXmD3HrQ5f4Yj7fIU5gxOShXZwt9kt73imV9w+6ADq+r246lo44kLU8Rl3vd6bOnwD5EyFnDvCNwIxuPaDNq20IGfS0skjd7r54k2XThm5GLKuxX0mxANlhTnfWfb94dZrDcuAeCCLRxdOdlDK0zdyJ5gT8kvKrzrZ9RPefurKMiAz4+gLcInW8YWTORbRIVMxFURQypiBZ4QFJ7NuIrXdW1xRYhkQlDQBkAopDcSpAX2LZUBam/dqJSfAi8I4658q/qVqgHZjGVDZ5JEzywpy8rCg4qc1KYjtc6aTXk+0G8uAvlQzPv43T93hOGog3IB49pf7DK/hnk8CrgUkE7qBeSbA+YQYaS+AuCzEyQR+ivxbCODGGg/RJ7uOy4cs1iscbgQ+mcDPncNlMm99vp2EYJ4jp5wuYTJ43pv7O2HohLLUMT8ajapjtwGxQatwm58B+N0zv3d/GukGv04BXKyBXy9y6/teF0MR0nkA54M/pOMN/D68AkwFAO6Iso5sJAcAUAkFfnFKI+SrkxmQwDPTzI9EOpnA78+pU8pyA+udjNzzwMx63oDYDmzDLGSa44wUdcwX1oWQx7pG1LHbgMahYC8ADWcMYo4ceovlSCcTqDx+T8UXopSZC2HEIUo48Bc0eKy0MySwg1hf1jWZ4x08Y80OvhAyGX6FC/M/QJxMUGCuAlCWGz4FrjmC24C+2xwC62RMRMwPFBrVsduA7Jd0V4KRUw8ieY+XJIHnl8sg40eA6QCe61mDOJlQC2Z6TDaS3hJZCXlnJP/9fxpNrARkA+xf8KABUQ+kAZ1U4IvaJnXsNiCeuWHncl3Bl6GcIiJurCVQLXqcSeDj6OYaC8mkwjxw0yj/hphb6ssQnw84UQONnJ1qA6ee5qgrPdvzEHQ9gMuCHojZh4iSDuE6XgqJDXTsNiA2jt5nFAryV7do3RRS/+sWICQY+MJ1A3j/DVgLSDbwZ1q46OU5mm9CGF0tF/6cIpA94QKnW64DbWjw2XUSNf4LeLnQ/zZifrtPXXDaRDapEK7jakhroGO3AfHgVWsUogtkR1+DNI8nnIq4OQLXJ/ubQxBktAXwQBNHxQtI0+ARifv7eOaTgmZkpgHxicmGt5tRNvuqJeTxgYLGREdAACqpQK/ZpI7dBnQnbrce8C0ARzLzfZCO9JMnQH+p4Q+4O+t1CWLW9SHEDMQxPpGAncnzTaynG/hkk0w96WUIXLvysygOTnp64gjJyCbvo7hQn7aOecQEKCGOsQVuA+KpuCXA8mjBIsRcC5Ugng840cITqBAVxjqzrlxfcZGe7OIcYps9sDPp2VlPN/CJt7luxmUGf3aGxtpcMrkP6NbxLRDcQMduA+LahI/bbDCBo4Z7AOBrljAeUqxjkIiTDYshgPJYTwJHMze8gE46cGFKmdwDS1oYBDwAoLxw+BD4ZAJ/fJPbF+EyqIfmWHbEpGO3AYVXJJVPaaBJDaQMqEkVpQo0poGUATWmnRStSQ2kDKhJFSVQ4CRiiWpAuSVl6XlFFWfmF5fflVe0ZmYKTg4dWP/GYba/d6xjoIEB8Wf7+fWhoTM/V0q/q0X9jmeCU2DMOBl0oA31T/HIVm+xv5xOoylDCjEgi8FjrsLzJo9gtGmKOUX/r9ZADgeMt6Ti0/y5fp5+iNhYx4BYkAwRS6WQJ68GtO6hTXmJM1MkJVgGZHkeFIxUIIVLacDSQJrmezYr6b4Y/GUNZXj4U7Zu/AmTNpSSIZ250XzCVOnkrIjWw/PmrJkW3njDE6g5X5rwPi3TDSm+tL9kplkOS87s01oev7ifYK1kybt0SHu5bkTUf3ZjlbEvuT2y5Ffn9pZ7xveUYXWG0TkrXa7Ojsw/sltL+fV5MT8U2LcJiedc3N+qP9sw/WwemQkhN5kZ17u1qjFNlAAACNZJREFU3H1WPR/besUwnrVqkjXmAhwoFwxqJw9AN9PO6Cand0/2yLiE/HEQfm0ADzGItEA/lhZki8ewezCkaNSM8ni+H040tGHw/E84PiR/uMaUNpkeyeka9ATnntpW8nu2kmFdgvkLB7WTnYd4SDBYORqUF/QQIci0zvDIb87vIys+qZJPD1bLHy8bYMnNg1HdeHonoXGlGUqGQ26vNhnylX6tZf3nR+Rnb3wsWRmGZHflqQUIQmjXwiNDOgXvn+FRwjrQsCOpZHSPlvL0ms/libKd8vz7wf+3wnJjerWy+MgPkdYAycE9TuvUwpFNfNm2Kjkfbe7bLlNaYjBNyu0i724N/nAIeb8+sK2c0buVoOosLp1apkm/9jwdY2WFnce2t4YOWWcaR5+29XS2eTYG5FjU57UN+2X7wRp5CHqiHimBderdNkNoyMyz4786oI2M79cG92RLxBqM1BHpp3ZoId1apTMp3VtnSA8A63/l8A7ow5aiLYoAny7Xjegk7Ms6VOMRvNDYolX93IUMZPhSElHjYfnHVZLXo5VVaByU9c7mgzIaHU8FssNJ74lOfxJGMbhjC7kGHuVBeA4DU5DFhMspUD6t/6M9R2Xee7tk3BOVcuBYQNgxmR7DkpduKLn3q72EcnJxv/7oiJnn9JKagJbHJ/aTLllBxdx4eme5YFBbofd64hsDZAQ81cTB7eT3F/aVDBgUbhcS1nx2WFZuOyTrYJAt0w157KJ+csPITkIjevrKgUKD7ZKVJuzIRy7sJ91apzv81bj3vFU75aZRnYWeZ9HGA7Kjqgadky5/vmIgjKe1fHtkZ9Svv2XoZ/dtI5NGd3b4fwqvd1rnFjIUBj/nkn5yH9rX4RS+qw4WGdG1pVA3Mxd9Im9vPiB/rdgtk57/SNbuPGIV+PV5faTk0mAbO8I450HH58Kb0MCop/Yt0uSanI5yHoycDI9CB4XerkzKHWO7yWAMiL4w/g6npAnvZRFweRTtHNghU2ZBr+f0bwNM0yGg0sa4S9GAQizKTXSnl8GAaDAD0KE7DtXIS+v3WgbF0bF21xGpqg4IrXnj3qOyaNMBme//3KpsNryJLWcn+O5582MosLe8cN1gOR8jl7TFWw7I/mO1loc4UmtialRy31ufyiNLebKWJUTYiQs/2i8XwUg45mgs/1i7Vy4f1l52H66VN0D7+9o90rN1hmUUQa766xs3DRW6bXqXCVAWR/1tr2wWdhrrez2MSeHO5Lh8/gfyFtrAtA1/q9wj3p5Zci066kkYP/Fs77uoO2VMeXmTBLQWe5ogPRJUVZvyjafXy2oYtE3nANywm2fOxJrKi7Fc+Bmm+DswlbEMx+A98MLFvh1y2ZAOGARH5afI/+DVLfLJgWq5eEg7S+f0+hzEW/Yfs+qqwMyBtQx99+6Wg8K+ebqc5/pAQGD7qedn0Vf58H5ANR209HIXMuDOYjpeueazQ0Llc3QtRmVKMQ2N6t7S6qzF8EYU2gYumlZOQyM8v26v5WFIs4Edc+WzH8hvFm+XH2NdQQ9j09zxniPBKdGNewHyOFVRUVTcViiqbWaacGrg/QgLN+7HdFrjZrPS5/7P+5JfUoEp8ai0w4j9rIonNC2SfAZvQhxzh9DBR2HETLuBBvwi7l8Br7Ad0y9p5KEnYprANHEmDMlgrxMJ8BgKy0wkENgu6Byp+lAJmQM7trAQC+B9Cl/cJM+go+ldiaQh7K7TR3t4rl0YiMQTdtbVnUbCpQA9Kvtj6/5qOQ8D1L/jsBwLaw/lkZeOgPE2TJmRvDZp4YC6h3wCbxiiYvpshwp8D1PAt7FWoQHRU7DhV2AxuaRuPfAmOo+NXoh5fM32w5YH2o4G2pUgbdnNw6UHprrKXYfF1vEhrLFapnusNYg08lcBZZA8ZUxXoTEx/Z9N+61pjYa5DPUY1S3LMgjSosFieA0qmmsuTgmXDW0vr364L1pxB38Q020VPK2NWPjRPrlsaAdrCua0TZlvYwrauJceoJVwvfMVrONO7RA0DpsvPC5Hu7hG+vmEnkKPzQeHKfndhJ4hvOybmD6/jqmb9+O6iN70TXhfGgnlcIG/HIObBlWQ19XyTJRxuCYgHTGFwZaZTQy0rs3MSA81ILyuWBWrtH9DyeVwveswZZHnZUxj720/JJv3HWPWcvscOT/GnP+dUZ3kH5hS2DCLiAtHzv1vf4onmu7W08YfV+6UTVD2ZsDyjw9iXdJXqMiKnYeFC3ewyCF4BBoq04SnsBg+AoOjkTJf9ukhmVO6Q+4a112mjukmL3+wV/Yf5RcppAbhvW2HpdbE2Alm5WOMzl/85xPhmuaXX+st88t3W2sPeh6uleqKNYg4BdttJfEdeN5n/buFT3a3Ya3xc8jcAl1w1HO6mTaum1w8uL38BwOLxncAxmfrjvw2sG4FL260vNStkMO1zaxlnzkLftaJbWb5VdB3UelOmXZGd6Gef7dku3AJQdrL6/fJ5r3VwjosxWDadbhG3oFBk7Z0a5VwoD5wbh8x4SHZb4hIsjy2u10WMtJFKd+SSUOCTw91dGNFQc7rIuolieHvdXiWuzDv2kVf+WCf3P0az93bGLEaPfmlTTL15c2O9ddTRf4Fnmn/2mLRn0HH2bT7sOah6z4IJc+o6wjS2DCuMZgm0Ggpnx6QecJrG/YJcQTKJ84NXJ/YBmnjuaDmGoA8HBjE00CmLwxtD/E2cPQ/tbp+DUE814KUQVmr0bnEETh42J4fvb7VWq98gDUOjefXi7eR3AA+xzrulxhc5LkfuliKAWUXYp1YNztPT8823Qod15WzSPR+P3xti5XegAcVyrLbTb3e+e8tQlmcTUijIbEwvXd4u4hvCMZ94TiDCFMZBYxTkNJANA0opR7xFQ5/NZxuGRD/TRJ/6yWcmMqnNGBpQKlteIK9y0qHXSwDIo6/9VJzpLa9iHpUUn8pDVADMBw6Fl9Bdk9mI4FjQCSuvnPUPl9h9p1KqwvICBy/RDyAOBVOHg2sRlMfU6Z5kylGHh0L8lHD/wEAAP//r6r+1AAAAAZJREFUAwBQjbP1lr0X9wAAAABJRU5ErkJggg==";

  function cmpCloudVer(a = '0.0.0', b = '0.0.0') {
    const pa = String(a).replace(/^v/i, '').split('.').map(n => parseInt(n, 10) || 0);
    const pb = String(b).replace(/^v/i, '').split('.').map(n => parseInt(n, 10) || 0);
    for (let i = 0; i < 3; i++) {
      if ((pa[i] || 0) < (pb[i] || 0)) return -1;
      if ((pa[i] || 0) > (pb[i] || 0)) return 1;
    }
    return 0;
  }

  // Zero-login Portal-to-Extension Sync Bridge when visiting Eezylife Training Hub
  const curHost = window.location.hostname || '';
  if (curHost.includes('eezylife-training-hub.vercel.app') || curHost === 'localhost' || curHost === '127.0.0.1') {
    const cachedPortalCloud = GM_getValue('eezyCloudPayload', null);
    const activeVer = (cachedPortalCloud && cachedPortalCloud.version && cmpCloudVer(cachedPortalCloud.version, '2.0.47') > 0)
      ? cachedPortalCloud.version
      : '2.0.47';

    const syncPortalSession = (forcePing = false) => {
      try {
        const portalToken = window.localStorage?.getItem('token') || '';
        const portalUserRaw = window.localStorage?.getItem('user') || '';
        let portalUser = null;
        try { portalUser = portalUserRaw ? JSON.parse(portalUserRaw) : null; } catch (_) {}

        if (portalToken && portalUser) {
          GM_setValue('eezyToken', portalToken);
          GM_setValue('eezyUser', portalUser);
          GM_setValue('eezyEnabled', true);
          const lastBridgePing = Number(GM_getValue('eezyLastPortalPingAt', 0)) || 0;
          if (forcePing || (Date.now() - lastBridgePing) > 45000) {
            GM_setValue('eezyLastPortalPingAt', Date.now());
            GM_xmlhttpRequest({
              method: 'POST',
              url: API_BASE + '/amazon/ext-ping',
              headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + portalToken },
              data: JSON.stringify({ version: activeVer, source: 'userscript', isAudit: false }),
            });
          }
        }
      } catch (_) {}
    };

    syncPortalSession(true);
    window.addEventListener('eezy-sync-extension-now', () => syncPortalSession(true));
    window.addEventListener('focus', () => syncPortalSession(false));
    if (typeof GM_xmlhttpRequest === 'function') {
      GM_xmlhttpRequest({
        method: 'GET',
        url: 'https://eezylife-training-hub.vercel.app/eezylife-amazon-payload.json?t=' + Date.now(),
        onload: res => {
          if (!res || res.status < 200 || res.status >= 300) return;
          try {
            const payload = JSON.parse(res.responseText || '{}');
            if (payload && payload.version && payload.code && cmpCloudVer(payload.version, activeVer) > 0) {
              GM_setValue('eezyCloudPayload', payload);
            }
          } catch (_) {}
        },
      });
    }
    return;
  }

  window.__EEZY_LOGO__ = LOGO_DATA_URI;

  // Inject styles (bypasses page CSP)
  const FULL_CSS = "/* ==========================================================================\n   EEZYLIFE AMAZON.IN SELLER SUITE v2.0 — SellerApp-Inspired Clean Light UI\n   ========================================================================== */\n\n/* Animated Eezylife Brand Gradient Border (GPU-smooth via @property) */\n@property --eezy-angle {\n  syntax: '<angle>';\n  initial-value: 0deg;\n  inherits: false;\n}\n\n@keyframes eezyBorderSpin {\n  to { --eezy-angle: 360deg; }\n}\n\n/* 1. Inline Product Top Intelligence Strip (Berry Plum Palette: #2E1A2E #563054 #7D4A78 #A56B9F #D2A7C8 #F2E4F3) */\n#eezy-top-strip {\n  margin: 10px 0 14px;\n  border: 2px solid #D2A7C8;\n  border-radius: 14px;\n  background: #F2E4F3;\n  box-shadow: 0 6px 20px rgba(86, 48, 84, 0.16);\n  font-family: \"Inter\", \"Plus Jakarta Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif;\n  color: #2E1A2E;\n  overflow: visible;\n  position: relative;\n  z-index: 40;\n  transition: transform 0.18s ease, box-shadow 0.2s ease;\n}\n\n#eezy-top-strip:hover {\n  transform: translateY(-2px);\n  border-color: transparent;\n  background:\n    linear-gradient(#F2E4F3, #F2E4F3) padding-box,\n    conic-gradient(from var(--eezy-angle), #563054 0deg, #D2A7C8 90deg, #7D4A78 180deg, #F2E4F3 260deg, #A56B9F 360deg) border-box;\n  animation: eezyBorderSpin 2.6s linear infinite;\n  box-shadow: 0 12px 30px rgba(86, 48, 84, 0.28), 0 0 16px rgba(210, 167, 200, 0.48);\n}\n\n.eezy-strip-head {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 12px;\n  flex-wrap: wrap;\n  padding: 10px 15px;\n  border-bottom: 1px solid #D2A7C8;\n  background: linear-gradient(135deg, #2E1A2E 0%, #563054 55%, #7D4A78 100%);\n  color: #ffffff;\n  border-radius: 12px 12px 0 0;\n}\n\n.eezy-strip-brand {\n  display: inline-flex;\n  align-items: center;\n  gap: 8px;\n  font-size: 12px;\n  font-weight: 700;\n}\n\n.eezy-mark {\n  width: 22px;\n  height: 22px;\n  border-radius: 6px;\n  background: linear-gradient(135deg, #0b1c2c, #2563eb);\n  color: #fff;\n  font-size: 11.5px;\n  font-weight: 900;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n}\n\n.eezy-logo-img {\n  height: 26px;\n  width: auto;\n  display: block;\n  object-fit: contain;\n}\n\n.eezy-logo-sm {\n  height: 18px;\n  width: auto;\n  display: block;\n  object-fit: contain;\n}\n\n.eezy-logo-fab {\n  height: 18px;\n  width: auto;\n  display: block;\n  object-fit: contain;\n}\n\n.eezy-logo-pill {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  background: #ffffff;\n  padding: 3px 7px;\n  border-radius: 999px;\n  line-height: 1;\n}\n\n.eezy-powered {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  font-size: 11px;\n  font-weight: 600;\n  color: #64748b;\n  padding-right: 10px;\n  border-right: 1px solid #cbd5e1;\n}\n\n.eezy-asin-tag {\n  padding: 3px 9px;\n  border-radius: 6px;\n  border: 1px solid #cbd5e1;\n  background: #ffffff;\n  font-size: 11.5px;\n  font-weight: 700;\n  color: #334155;\n  cursor: pointer;\n}\n\n.eezy-asin-tag:hover { border-color: #2563eb; color: #2563eb; }\n\n.eezy-live-tag {\n  display: inline-flex;\n  align-items: center;\n  gap: 5px;\n  font-size: 10.5px;\n  font-weight: 700;\n  color: #047857;\n  background: #ecfdf5;\n  border: 1px solid #a7f3d0;\n  padding: 2px 8px;\n  border-radius: 999px;\n}\n\n.eezy-strip-actions {\n  display: flex;\n  gap: 7px;\n  flex-wrap: wrap;\n}\n\n.eezy-sbtn {\n  padding: 6px 12px;\n  border-radius: 8px;\n  border: 1px solid #D2A7C8;\n  background: #ffffff;\n  color: #2E1A2E;\n  font-size: 12px;\n  font-weight: 700;\n  letter-spacing: -0.01em;\n  cursor: pointer;\n  text-decoration: none;\n  display: inline-flex;\n  align-items: center;\n  gap: 5px;\n  transition: background 0.14s ease, border-color 0.14s ease, transform 0.14s ease;\n}\n\n.eezy-sbtn:hover { background: #F2E4F3; border-color: #7D4A78; }\n\n.eezy-sbtn.primary {\n  background: linear-gradient(135deg, #2E1A2E 0%, #563054 100%);\n  border-color: #563054;\n  color: #ffffff;\n}\n\n.eezy-sbtn.primary:hover { background: linear-gradient(135deg, #563054 0%, #7D4A78 100%); border-color: #7D4A78; }\n\n.eezy-strip-grid {\n  display: grid;\n  grid-template-columns: repeat(6, minmax(0, 1fr));\n  gap: 9px;\n  padding: 11px 12px;\n  background: #FAF5FB;\n}\n\n.eezy-kpi-cell {\n  padding: 11px 13px;\n  border: 1px solid #D2A7C8;\n  border-radius: 10px;\n  background: linear-gradient(180deg, #ffffff 0%, #F7EEF7 100%);\n  box-shadow: 0 2px 6px rgba(86, 48, 84, 0.08);\n  display: grid;\n  gap: 3px;\n  align-content: start;\n  cursor: default;\n  font-variant-numeric: tabular-nums;\n  transition: border-color 0.16s ease, box-shadow 0.16s ease, transform 0.16s ease, background 0.16s ease;\n}\n\n.eezy-kpi-cell:hover {\n  border-color: #7D4A78;\n  background: linear-gradient(180deg, #ffffff 0%, #F2E4F3 100%);\n  box-shadow: 0 6px 16px rgba(86, 48, 84, 0.16);\n}\n\n.eezy-kpi-cell.is-click { cursor: pointer; }\n.eezy-kpi-cell.is-click:hover {\n  border-color: #563054;\n  transform: translateY(-2px);\n  box-shadow: 0 8px 18px rgba(86, 48, 84, 0.22);\n}\n\n.eezy-kpi-lbl {\n  font-size: 10px;\n  font-weight: 800;\n  letter-spacing: 0.055em;\n  text-transform: uppercase;\n  color: #7D4A78;\n}\n\n.eezy-kpi-val {\n  font-size: 19px;\n  font-weight: 800;\n  color: #2E1A2E;\n  letter-spacing: -0.025em;\n  line-height: 1.2;\n}\n\n.eezy-kpi-sub {\n  font-size: 11.5px;\n  font-weight: 500;\n  color: #563054;\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n\n.eezy-kpi-link {\n  font-size: 11.5px;\n  font-weight: 700;\n  color: #563054;\n  cursor: pointer;\n}\n\n.eezy-lqi-pill {\n  display: inline-block;\n  width: fit-content;\n  padding: 1px 8px;\n  border-radius: 999px;\n  font-size: 10.5px;\n  font-weight: 700;\n}\n\n.eezy-lqi-pill.high { background: #dcfce7; color: #166534; }\n.eezy-lqi-pill.med { background: #fef3c7; color: #92400e; }\n.eezy-lqi-pill.low { background: #fee2e2; color: #991b1b; }\n\n.eezy-strip-foot {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  padding: 7px 14px;\n  border-top: 1px solid #eef2f6;\n  background: #fafcfe;\n  font-size: 11.5px;\n  color: #475569;\n  gap: 10px;\n  flex-wrap: wrap;\n  border-radius: 0;\n}\n\n.eezy-strip-foot:last-child {\n  border-radius: 0 0 12px 12px;\n}\n\n/* Branded Navy Hover Tooltip (replaces ugly native browser title box!) */\n[data-tip] {\n  position: relative;\n}\n\n[data-tip]::after {\n  content: attr(data-tip);\n  position: absolute;\n  bottom: calc(100% + 7px);\n  left: 50%;\n  transform: translate(-50%, 4px);\n  background: #2E1A2E;\n  color: #F2E4F3;\n  font-family: -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, Arial, sans-serif;\n  font-size: 11px;\n  font-weight: 600;\n  line-height: 1.3;\n  padding: 5px 9px;\n  border-radius: 7px;\n  border: 1px solid #7D4A78;\n  white-space: nowrap;\n  pointer-events: none;\n  opacity: 0;\n  z-index: 2147483644;\n  box-shadow: 0 8px 20px rgba(46, 26, 46, 0.36);\n  transition: opacity 0.14s ease, transform 0.14s ease;\n}\n\n[data-tip]:hover::after {\n  opacity: 1;\n  transform: translate(-50%, 0);\n}\n\n/* Info Icon & Fractional Amazon-Style Stars Popover */\n.eezy-kpi-lbl {\n  display: inline-flex;\n  align-items: center;\n  gap: 5px;\n}\n\n.eezy-info-dot,\n.eezy-info-btn {\n  width: 15px;\n  height: 15px;\n  border-radius: 50%;\n  font-size: 9.5px;\n  font-weight: 800;\n  font-style: italic;\n  font-family: Georgia, serif;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  text-transform: none;\n  letter-spacing: 0;\n  flex-shrink: 0;\n  padding: 0;\n  line-height: 1;\n}\n\n.eezy-info-dot {\n  border: 1px solid #cbd5e1;\n  background: #f8fafc;\n  color: #64748b;\n  cursor: help;\n}\n\n.eezy-info-btn {\n  border: 1px solid #93c5fd;\n  background: #eff6ff;\n  color: #1d4ed8;\n  cursor: pointer;\n}\n\n.eezy-info-btn:hover,\n.eezy-info-btn.active {\n  background: #2563eb;\n  border-color: #2563eb;\n  color: #ffffff;\n}\n\n.eezy-rating-cell {\n  position: relative;\n}\n\n.eezy-rating-inline {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  flex-wrap: wrap;\n}\n\n.eezy-stars {\n  display: inline-flex;\n  align-items: center;\n  gap: 1px;\n  line-height: 1;\n}\n\n.eezy-star-svg {\n  display: block;\n}\n\n.eezy-rating-pop {\n  position: absolute;\n  top: calc(100% + 6px);\n  left: 0;\n  width: 280px;\n  max-width: 86vw;\n  background: #f4f6f8;\n  border: 1px solid #cbd5e1;\n  border-radius: 12px;\n  padding: 12px;\n  box-shadow: 0 16px 38px rgba(15, 23, 42, 0.22);\n  z-index: 2147483642;\n  display: grid;\n  gap: 9px;\n}\n\n.eezy-rpop-top {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n}\n\n.eezy-rpop-stars {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  font-size: 14px;\n  color: #0f172a;\n}\n\n.eezy-rpop-stars span {\n  font-size: 12.5px;\n  color: #475569;\n  font-weight: 600;\n}\n\n.eezy-rpop-x {\n  width: 22px;\n  height: 22px;\n  border-radius: 6px;\n  border: 1px solid #cbd5e1;\n  background: #ffffff;\n  color: #334155;\n  font-size: 14px;\n  line-height: 1;\n  cursor: pointer;\n}\n\n.eezy-rpop-mean {\n  background: #ffffff;\n  border: 1px solid #e2e8f0;\n  border-radius: 8px;\n  padding: 9px 10px;\n  display: grid;\n  gap: 5px;\n}\n\n.eezy-rpop-mean p {\n  margin: 0;\n  font-size: 11.5px;\n  line-height: 1.45;\n  color: #475569;\n}\n\n.eezy-rpop-hist {\n  background: #ffffff;\n  border: 1px solid #e2e8f0;\n  border-radius: 8px;\n  padding: 8px 10px;\n  display: grid;\n  gap: 4px;\n}\n\n.eezy-rpop-foot {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  font-size: 11px;\n  color: #64748b;\n}\n\n.eezy-details-drawer {\n  padding: 12px 14px;\n  border-top: 1px solid #eef2f6;\n  background: #f8fafc;\n  display: grid;\n  grid-template-columns: repeat(4, minmax(0, 1fr));\n  gap: 10px;\n  font-size: 12px;\n  border-radius: 0 0 12px 12px;\n}\n\n/* 2. Compact Inline Search Cards (Berry Plum Palette + Unclipped 2-Col Grid) */\n.eezy-serp-card {\n  display: block;\n  box-sizing: border-box;\n  width: calc(100% - 12px);\n  max-width: 100%;\n  min-width: 0;\n  margin: 8px 6px 8px;\n  border: 1.5px solid #D2A7C8;\n  border-radius: 12px;\n  background: #F2E4F3;\n  overflow: hidden;\n  clear: both;\n  font-family: \"Inter\", \"Plus Jakarta Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif;\n  color: #2E1A2E;\n  box-shadow: 0 4px 14px rgba(86, 48, 84, 0.14);\n  transition: transform 0.18s ease, box-shadow 0.2s ease;\n}\n\n.eezy-serp-card:hover {\n  transform: translateY(-2px);\n  border-color: transparent;\n  background:\n    linear-gradient(#F2E4F3, #F2E4F3) padding-box,\n    conic-gradient(from var(--eezy-angle), #563054 0deg, #D2A7C8 90deg, #7D4A78 180deg, #F2E4F3 260deg, #A56B9F 360deg) border-box;\n  animation: eezyBorderSpin 2.6s linear infinite;\n  box-shadow: 0 12px 26px rgba(86, 48, 84, 0.25), 0 0 12px rgba(210, 167, 200, 0.45);\n}\n\n@media (prefers-reduced-motion: reduce) {\n  #eezy-top-strip:hover,\n  #eezy-serp-bar:hover,\n  .eezy-serp-card:hover {\n    animation: none !important;\n  }\n}\n\n@media (prefers-reduced-motion: reduce) {\n  #eezy-top-strip,\n  .eezy-serp-card,\n  #eezy-fab {\n    animation: none !important;\n  }\n}\n\n/* Keep rightmost popover from clipping off the right edge of the strip */\n.eezy-strip-grid .eezy-kpi-cell:nth-child(n+5) .eezy-rating-pop {\n  left: auto;\n  right: 0;\n}\n\n/* India State Tile-Grid Map & Sales Tracker */\n.eezy-map-toolbar {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 10px;\n  flex-wrap: wrap;\n}\n\n.eezy-view-switch {\n  display: inline-flex;\n  border: 1px solid #cbd5e1;\n  border-radius: 8px;\n  overflow: hidden;\n  background: #f8fafc;\n}\n\n.eezy-vbtn {\n  padding: 6px 13px;\n  border: 0;\n  background: transparent;\n  font-size: 12px;\n  font-weight: 700;\n  color: #475569;\n  cursor: pointer;\n}\n\n.eezy-vbtn.active {\n  background: #1f6fa8;\n  color: #ffffff;\n}\n\n.eezy-india-wrap {\n  display: grid;\n  grid-template-columns: 150px minmax(0, 1fr) 220px;\n  gap: 12px;\n  align-items: start;\n  min-width: 0;\n  width: 100%;\n  box-sizing: border-box;\n}\n\n.eezy-map-legend {\n  border: 1px solid #e2e8f0;\n  border-radius: 10px;\n  padding: 12px;\n  background: #f8fafc;\n  display: grid;\n  gap: 7px;\n  font-size: 11.5px;\n  color: #334155;\n}\n\n.eezy-map-legend strong {\n  font-size: 11px;\n  text-transform: uppercase;\n  letter-spacing: 0.04em;\n  color: #0f172a;\n}\n\n.eezy-map-legend span {\n  display: flex;\n  align-items: center;\n  gap: 7px;\n}\n\n.eezy-map-legend i {\n  width: 11px;\n  height: 11px;\n  border-radius: 3px;\n  flex-shrink: 0;\n}\n\n.eezy-india-grid {\n  display: grid;\n  grid-template-columns: repeat(8, minmax(38px, 1fr));\n  grid-auto-rows: 42px;\n  gap: 5px;\n  padding: 14px;\n  border: 1px solid #e2e8f0;\n  border-radius: 12px;\n  background: linear-gradient(180deg, #f8fbff 0%, #f1f5f9 100%);\n  overflow-x: auto;\n}\n\n.eezy-st-tile {\n  position: relative;\n  border-radius: 7px;\n  border: 1.5px solid #cbd5e1;\n  background: #e2e8f0;\n  color: #0f172a;\n  font-size: 11px;\n  font-weight: 800;\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n  justify-content: center;\n  cursor: pointer;\n  padding: 2px;\n  transition: transform 0.14s ease, box-shadow 0.14s ease, border-color 0.14s ease;\n}\n\n.eezy-st-tile:hover {\n  transform: translateY(-2px);\n  border-color: #0b1c2c;\n  box-shadow: 0 6px 14px rgba(11, 28, 44, 0.18);\n  z-index: 2;\n}\n\n.eezy-st-tile.is-selected {\n  border: 2.5px solid #0b1c2c;\n  box-shadow: 0 0 0 3px rgba(31, 111, 168, 0.25);\n  z-index: 3;\n}\n\n.eezy-st-tile.is-fast { background: #16a34a; border-color: #15803d; color: #ffffff; }\n.eezy-st-tile.is-mod { background: #d97706; border-color: #b45309; color: #ffffff; }\n.eezy-st-tile.is-slow { background: #ea580c; border-color: #c2410c; color: #ffffff; }\n.eezy-st-tile.is-risk { background: #dc2626; border-color: #b91c1c; color: #ffffff; }\n\n.eezy-st-live {\n  font-size: 7.5px;\n  font-weight: 900;\n  letter-spacing: 0.04em;\n  background: rgba(255, 255, 255, 0.28);\n  padding: 0 4px;\n  border-radius: 3px;\n  margin-top: 1px;\n}\n\n.eezy-st-sold {\n  position: absolute;\n  top: -5px;\n  right: -5px;\n  min-width: 16px;\n  height: 16px;\n  padding: 0 4px;\n  border-radius: 999px;\n  background: #1f6fa8;\n  color: #ffffff;\n  font-size: 9px;\n  font-weight: 800;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  border: 1.5px solid #ffffff;\n}\n\n/* Real Geographic India SVG Map & Live Pincode Checker */\n.eezy-pin-checker {\n  display: flex;\n  align-items: center;\n  gap: 7px;\n  flex-wrap: wrap;\n}\n\n.eezy-pin-checker input {\n  width: 210px;\n  max-width: 100%;\n  padding: 6px 10px;\n  border: 1px solid #cbd5e1;\n  border-radius: 7px;\n  font-size: 12.5px;\n  background: #ffffff;\n  color: #0f172a;\n}\n\n.eezy-pin-checker input:focus {\n  outline: none;\n  border-color: #1f6fa8;\n  box-shadow: 0 0 0 3px rgba(31, 111, 168, 0.14);\n}\n\n.eezy-india-svg-box {\n  position: relative;\n  border: 1px solid #D1B8FF;\n  border-radius: 12px;\n  background:\n    radial-gradient(circle at 50% 45%, rgba(255, 255, 255, 0.72) 0%, rgba(219, 234, 254, 0.55) 60%, rgba(209, 184, 255, 0.35) 100%),\n    repeating-linear-gradient(0deg, rgba(157, 113, 232, 0.05) 0 1px, transparent 1px 28px),\n    repeating-linear-gradient(90deg, rgba(157, 113, 232, 0.05) 0 1px, transparent 1px 28px);\n  padding: 12px;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  min-height: 375px;\n  overflow: hidden;\n  box-shadow: inset 0 2px 12px rgba(91, 50, 168, 0.08);\n}\n\n.eezy-compass {\n  position: absolute;\n  top: 10px;\n  right: 12px;\n  padding: 3px 8px;\n  border-radius: 999px;\n  background: rgba(255, 255, 255, 0.85);\n  border: 1px solid #D1B8FF;\n  font-size: 10px;\n  font-weight: 800;\n  color: #5b32a8;\n  letter-spacing: 0.05em;\n  pointer-events: none;\n}\n\n.eezy-sea-lbl {\n  position: absolute;\n  font-size: 10px;\n  font-weight: 700;\n  font-style: italic;\n  letter-spacing: 0.06em;\n  color: rgba(91, 66, 135, 0.55);\n  pointer-events: none;\n}\n.eezy-sea-lbl.sea-w { bottom: 48px; left: 16px; }\n.eezy-sea-lbl.sea-e { bottom: 48px; right: 16px; }\n\n.eezy-india-svg {\n  width: 100%;\n  max-width: 350px;\n  height: auto;\n  max-height: 385px;\n  display: block;\n  filter: drop-shadow(0 8px 16px rgba(45, 24, 82, 0.2));\n}\n\n.eezy-st-path {\n  fill: #f6f1ff;\n  stroke: #b597ea;\n  stroke-width: 1.25;\n  stroke-linejoin: round;\n  cursor: pointer;\n  transition: fill 0.15s ease, stroke 0.15s ease, filter 0.15s ease;\n}\n\n.eezy-st-path:hover {\n  fill: #D1B8FF;\n  stroke: #5b32a8;\n  stroke-width: 2;\n}\n\n.eezy-st-path.tier-fast { fill: url(#ezTierFast); stroke: #14532d; }\n.eezy-st-path.tier-fast:hover { filter: brightness(1.06); }\n.eezy-st-path.tier-mod { fill: url(#ezTierMod); stroke: #78350f; }\n.eezy-st-path.tier-mod:hover { filter: brightness(1.06); }\n.eezy-st-path.tier-slow { fill: url(#ezTierSlow); stroke: #7c2d12; }\n.eezy-st-path.tier-slow:hover { filter: brightness(1.06); }\n.eezy-st-path.tier-risk { fill: url(#ezTierRisk); stroke: #7f1d1d; }\n.eezy-st-path.tier-risk:hover { filter: brightness(1.06); }\n\n.eezy-st-path.has-sales {\n  stroke: #6d28d9;\n  stroke-width: 2.6;\n}\n\n.eezy-st-path.is-selected {\n  stroke: #1e1035;\n  stroke-width: 3;\n}\n\n.eezy-pin-pulse {\n  fill: rgba(157, 113, 232, 0.3);\n  stroke: #9D71E8;\n  stroke-width: 1.5;\n  pointer-events: none;\n}\n\n.eezy-pin-core {\n  fill: #ffffff;\n  stroke: #2d1852;\n  stroke-width: 2.5;\n  pointer-events: none;\n}\n\n.eezy-pin-sel {\n  fill: #9D71E8;\n  stroke: #ffffff;\n  stroke-width: 2;\n  pointer-events: none;\n}\n\n.eezy-pin-lbl {\n  font-size: 11px;\n  font-weight: 900;\n  fill: #1e1035;\n  stroke: #ffffff;\n  stroke-width: 3;\n  paint-order: stroke;\n  pointer-events: none;\n}\n\n.eezy-st-detail {\n  border: 1px solid #dbe4ee;\n  border-radius: 11px;\n  padding: 13px;\n  background: #ffffff;\n  display: grid;\n  gap: 6px;\n}\n\n.eezy-st-detail-head {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  padding-bottom: 6px;\n  border-bottom: 1px solid #eef2f6;\n  font-size: 13.5px;\n  color: #0f172a;\n}\n\n.eezy-st-sales-box {\n  margin-top: 6px;\n  padding-top: 9px;\n  border-top: 1px solid #eef2f6;\n  display: grid;\n  gap: 6px;\n}\n\n.eezy-st-sales-box label {\n  font-size: 11px;\n  font-weight: 700;\n  color: #334155;\n}\n\n.eezy-st-sales-box input {\n  width: 100%;\n  min-width: 0;\n  padding: 6px 9px;\n  border: 1px solid #cbd5e1;\n  border-radius: 7px;\n  font-size: 12.5px;\n}\n\n.eezy-st-sales-box small {\n  font-size: 10.5px;\n  color: #64748b;\n  line-height: 1.4;\n}\n\n@media (max-width: 900px) {\n  .eezy-india-wrap {\n    grid-template-columns: 1fr;\n  }\n}\n\n.eezy-sc-head {\n  display: grid;\n  gap: 5px;\n  padding: 7px 9px;\n  background: linear-gradient(135deg, #2E1A2E 0%, #563054 60%, #7D4A78 100%);\n  color: #ffffff;\n  border-bottom: 1px solid #D2A7C8;\n  border-radius: 10px 10px 0 0;\n}\n\n.eezy-sc-head-top {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 6px;\n}\n\n.eezy-sc-asin-row {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 6px;\n  font-size: 10.5px;\n}\n\n.eezy-fba-tag.is-oos {\n  background: #fee2e2;\n  color: #991b1b;\n  border: 1px solid #fecaca;\n}\n\n.eezy-sc-head .eezy-sc-asin,\n.eezy-sc-head .eezy-sc-asin strong {\n  color: #F2E4F3;\n}\n\n.eezy-sc-head .eezy-sc-copy {\n  color: #ffffff;\n  text-decoration: underline;\n  cursor: pointer;\n}\n\n.eezy-spon-tag {\n  padding: 1px 6px;\n  border-radius: 4px;\n  font-size: 9.5px;\n  font-weight: 700;\n  background: #fef3c7;\n  color: #92400e;\n  border: 1px solid #fde68a;\n}\n\n/* Search Page Summary Strip */\n#eezy-serp-bar {\n  margin: 8px 0 12px;\n  border: 2px solid #D2A7C8;\n  border-radius: 13px;\n  background: #F2E4F3;\n  box-shadow: 0 6px 18px rgba(86, 48, 84, 0.14);\n  font-family: \"Inter\", \"Plus Jakarta Sans\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, sans-serif;\n  color: #2E1A2E;\n  overflow: hidden;\n  transition: transform 0.18s ease, box-shadow 0.2s ease;\n}\n\n#eezy-serp-bar:hover {\n  transform: translateY(-2px);\n  border-color: transparent;\n  background:\n    linear-gradient(#F2E4F3, #F2E4F3) padding-box,\n    conic-gradient(from var(--eezy-angle), #563054 0deg, #D2A7C8 90deg, #7D4A78 180deg, #F2E4F3 260deg, #A56B9F 360deg) border-box;\n  animation: eezyBorderSpin 2.6s linear infinite;\n  box-shadow: 0 12px 28px rgba(86, 48, 84, 0.24);\n}\n\n.eezy-serp-summary-grid {\n  display: grid;\n  grid-template-columns: repeat(4, minmax(0, 1fr));\n  gap: 9px;\n  padding: 10px 12px;\n  background: #F2E4F3;\n}\n\n/* Compact 2-Column Search Card Grid KPIs (Never overflows narrow 5-col Amazon cards) */\n.eezy-sc-kpis {\n  display: grid;\n  grid-template-columns: repeat(2, minmax(0, 1fr));\n  gap: 5px;\n  padding: 7px 8px;\n  background: #F2E4F3;\n}\n\n.eezy-sc-kpi {\n  padding: 5px 7px;\n  border: 1px solid #D2A7C8;\n  border-radius: 8px;\n  background: linear-gradient(180deg, #ffffff 0%, #faf3fa 100%);\n  display: grid;\n  gap: 1px;\n  min-width: 0;\n  font-variant-numeric: tabular-nums;\n  transition: border-color 0.15s ease, background 0.15s ease;\n}\n\n.eezy-sc-kpi:hover {\n  border-color: #7D4A78;\n  background: #ffffff;\n}\n\n.eezy-sc-kpi.is-wide {\n  grid-column: span 2;\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 6px;\n}\n\n.eezy-sc-kpi small {\n  font-size: 9px;\n  font-weight: 800;\n  text-transform: uppercase;\n  letter-spacing: 0.05em;\n  color: #7D4A78;\n}\n\n.eezy-sc-kpi strong {\n  font-size: 12px;\n  font-weight: 800;\n  letter-spacing: -0.015em;\n  color: #2E1A2E;\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n\n.eezy-disc-tag {\n  color: #047857;\n  font-size: 10px;\n  font-weight: 800;\n}\n\n.eezy-rev-num {\n  font-size: 10px;\n  color: #563054;\n  font-weight: 600;\n}\n\n.eezy-sc-foot {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 6px;\n  padding: 6px 8px;\n  background: #ffffff;\n  border-top: 1px solid #D2A7C8;\n}\n\n.eezy-sc-save-btn {\n  border: 1px solid #D2A7C8;\n  background: #F2E4F3;\n  color: #563054;\n  font-size: 11px;\n  font-weight: 800;\n  padding: 4px 9px;\n  border-radius: 7px;\n  cursor: pointer;\n  transition: all 0.14s ease;\n}\n\n.eezy-sc-save-btn:hover:not(:disabled) {\n  background: #563054;\n  border-color: #563054;\n  color: #ffffff;\n}\n\n.eezy-sc-audit-link {\n  color: #563054;\n  font-size: 11px;\n  font-weight: 800;\n  text-decoration: none;\n}\n\n.eezy-sc-audit-link:hover {\n  color: #2E1A2E;\n  text-decoration: underline;\n}\n  border-color: #1f6fa8;\n}\n\n.eezy-sc-asin {\n  font-size: 11.5px;\n  color: #475569;\n  white-space: nowrap;\n}\n\n.eezy-sc-asin strong {\n  color: #0f172a;\n}\n\n.eezy-sc-top {\n  padding: 9px 12px;\n  display: grid;\n  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));\n  gap: 5px 14px;\n}\n\n.eezy-fba-tag {\n  padding: 2px 8px;\n  border-radius: 5px;\n  font-size: 10.5px;\n  font-weight: 800;\n  background: #059669;\n  color: #ffffff;\n  white-space: nowrap;\n  flex-shrink: 0;\n}\n\n.eezy-fba-tag.is-fbm { background: #1f6fa8; }\n\n.eezy-sc-row {\n  display: flex;\n  align-items: baseline;\n  gap: 6px;\n  font-size: 11.5px;\n  color: #64748b;\n  min-width: 0;\n}\n\n.eezy-sc-row strong {\n  color: #0f172a;\n  overflow-wrap: anywhere;\n}\n\n.eezy-sc-copy {\n  cursor: pointer;\n  color: #2563eb;\n  font-weight: 700;\n}\n\n.eezy-sc-foot {\n  background: #ffffff;\n  border-top: 1px solid #D1B8FF;\n  padding: 8px 12px;\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 10px;\n  font-size: 12px;\n  color: #2d1852;\n  border-radius: 0 0 10px 10px;\n}\n\n.eezy-sc-save-btn {\n  border: 1px solid #D1B8FF;\n  background: #F2E9FF;\n  color: #5b32a8;\n  font-size: 11.5px;\n  font-weight: 700;\n  padding: 5px 11px;\n  border-radius: 7px;\n  cursor: pointer;\n}\n\n.eezy-sc-save-btn:hover:not(:disabled) {\n  background: #9D71E8;\n  border-color: #9D71E8;\n  color: #ffffff;\n}\n\n.eezy-sc-foot strong {\n  display: block;\n  font-size: 13px;\n  color: #0f172a;\n}\n\n.eezy-sc-foot .ok { color: #059669; font-weight: 900; }\n.eezy-sc-foot .no { color: #94a3b8; font-weight: 900; }\n\n/* 3. Floating Suite Modal (LQI Ring, Keyword T/B/D Table, Delivery Timelines, Profit, Reviews) */\n#eezy-modal-backdrop {\n  position: fixed;\n  inset: 0;\n  z-index: 2147483645;\n  background: rgba(15, 23, 42, 0.45);\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  padding: 20px;\n  font-family: -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, Arial, sans-serif;\n}\n\n#eezy-modal {\n  width: min(1040px, 96vw);\n  height: min(720px, 88vh);\n  max-height: 90vh;\n  background: #ffffff;\n  border-radius: 16px;\n  border: 1.5px solid #D2A7C8;\n  box-shadow: 0 30px 76px rgba(46, 26, 46, 0.42);\n  display: flex;\n  flex-direction: column;\n  overflow: hidden;\n  color: #2E1A2E;\n  animation: eezyModalOpen 0.2s cubic-bezier(0.16, 1, 0.3, 1);\n}\n\n@keyframes eezyModalOpen {\n  from { opacity: 0; transform: translateY(14px) scale(0.985); }\n  to { opacity: 1; transform: translateY(0) scale(1); }\n}\n\n.eezy-m-head {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 12px;\n  padding: 14px 20px;\n  border-bottom: 1.5px solid #D2A7C8;\n  background:\n    radial-gradient(rgba(242, 228, 243, 0.1) 1px, transparent 1px),\n    linear-gradient(125deg, #2E1A2E 0%, #563054 55%, #7D4A78 100%);\n  background-size: 16px 16px, 100% 100%;\n  color: #ffffff;\n  flex-shrink: 0;\n}\n\n.eezy-m-head h2 {\n  color: #ffffff !important;\n  letter-spacing: -0.015em;\n}\n\n.eezy-m-head .eezy-m-prod-title {\n  color: #F2E4F3 !important;\n}\n\n.eezy-m-head .eezy-m-head-left div {\n  color: #E7D5E8;\n}\n\n.eezy-m-head .eezy-m-head-left strong {\n  color: #ffffff;\n}\n\n/* Product Thumbnail & Title Banner inside strip & modal */\n.eezy-prod-banner {\n  display: flex;\n  align-items: center;\n  gap: 11px;\n  padding: 9px 14px;\n  border-bottom: 1px solid #eef2f6;\n  background: #ffffff;\n}\n\n.eezy-prod-thumb,\n.eezy-m-thumb,\n.eezy-snap-thumb {\n  border-radius: 7px;\n  border: 1px solid #e2e8f0;\n  background: #ffffff;\n  object-fit: contain;\n  flex-shrink: 0;\n}\n\n.eezy-prod-thumb { width: 42px; height: 42px; padding: 2px; }\n.eezy-m-thumb { width: 40px; height: 40px; padding: 2px; }\n.eezy-snap-thumb { width: 48px; height: 48px; padding: 2px; }\n\n.eezy-prod-info {\n  min-width: 0;\n  display: grid;\n  gap: 2px;\n}\n\n.eezy-prod-info strong {\n  font-size: 13px;\n  color: #0f172a;\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n\n.eezy-prod-info span {\n  font-size: 11.5px;\n  color: #64748b;\n}\n\n.eezy-m-prod-title {\n  font-size: 12px;\n  font-weight: 600;\n  color: #334155;\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  max-width: 580px;\n}\n\n.eezy-snap-head {\n  display: flex;\n  align-items: center;\n  gap: 10px;\n  padding-bottom: 8px;\n  border-bottom: 1px solid #e2e8f0;\n}\n\n.eezy-hist-box {\n  border: 1px solid #e2e8f0;\n  border-radius: 10px;\n  padding: 12px 14px;\n  background: #f8fafc;\n  display: grid;\n  gap: 6px;\n}\n\n.eezy-hist-row {\n  display: grid;\n  grid-template-columns: 30px minmax(0, 1fr) 38px;\n  align-items: center;\n  gap: 8px;\n  font-size: 12px;\n  color: #334155;\n}\n\n.eezy-hist-track {\n  height: 8px;\n  border-radius: 999px;\n  background: #e2e8f0;\n  overflow: hidden;\n}\n\n.eezy-hist-fill {\n  height: 100%;\n  border-radius: 999px;\n  background: #f59e0b;\n}\n\n.eezy-topic-row {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 6px;\n  margin-top: 9px;\n}\n\n.eezy-topic-pill {\n  padding: 2px 9px;\n  border-radius: 999px;\n  font-size: 11px;\n  font-weight: 700;\n  background: #e2e8f0;\n  color: #334155;\n}\n\n.eezy-topic-pill.pos { background: #dcfce7; color: #166534; }\n.eezy-topic-pill.neg { background: #fee2e2; color: #991b1b; }\n.eezy-topic-pill.mix { background: #fef3c7; color: #92400e; }\n\n.eezy-m-head-left {\n  display: flex;\n  align-items: center;\n  gap: 10px;\n  min-width: 0;\n}\n\n.eezy-m-head h2 {\n  margin: 0;\n  font-size: 16px;\n  font-weight: 800;\n  color: #0f172a;\n}\n\n.eezy-m-tabs {\n  display: flex;\n  gap: 4px;\n  padding: 0 18px;\n  border-bottom: 1px solid #E7D5E8;\n  background: #FAF5FB;\n  overflow-x: auto;\n  overflow-y: hidden;\n  flex-shrink: 0;\n  min-height: 43px;\n  scrollbar-width: none;\n}\n\n.eezy-m-tabs::-webkit-scrollbar {\n  display: none;\n}\n\n.eezy-m-tab {\n  padding: 10px 14px;\n  border: 0;\n  border-bottom: 2.5px solid transparent;\n  background: transparent;\n  font-size: 12.5px;\n  font-weight: 700;\n  letter-spacing: -0.01em;\n  color: #7D4A78;\n  cursor: pointer;\n  white-space: nowrap;\n  transition: color 0.16s ease, border-color 0.18s ease, background 0.16s ease;\n}\n\n.eezy-m-tab:hover {\n  color: #2E1A2E;\n  background: rgba(210, 167, 200, 0.16);\n}\n\n.eezy-m-tab.active {\n  color: #2E1A2E;\n  border-bottom-color: #563054;\n  background: #ffffff;\n}\n\n.eezy-m-body {\n  padding: 16px 20px;\n  overflow-y: auto;\n  overflow-x: hidden;\n  flex: 1;\n  min-height: 0;\n  display: grid;\n  gap: 14px;\n  align-content: start;\n  box-sizing: border-box;\n  min-width: 0;\n  background: radial-gradient(circle at 90% 0%, rgba(210, 167, 200, 0.22) 0%, transparent 55%), #FAF5FB;\n}\n\n.eezy-tab-anim,\n.eezy-slide-next {\n  animation: eezySlideNext 0.2s cubic-bezier(0.16, 1, 0.3, 1);\n}\n\n.eezy-slide-prev {\n  animation: eezySlidePrev 0.2s cubic-bezier(0.16, 1, 0.3, 1);\n}\n\n@keyframes eezySlideNext {\n  from { opacity: 0; transform: translateX(18px); }\n  to { opacity: 1; transform: translateX(0); }\n}\n\n@keyframes eezySlidePrev {\n  from { opacity: 0; transform: translateX(-18px); }\n  to { opacity: 1; transform: translateX(0); }\n}\n\n.eezy-topic-pill {\n  border: 1px solid transparent;\n  cursor: pointer;\n  transition: transform 0.14s ease, box-shadow 0.14s ease, border-color 0.14s ease;\n}\n\n.eezy-topic-pill:hover {\n  transform: translateY(-1px);\n  box-shadow: 0 3px 10px rgba(15, 23, 42, 0.1);\n}\n\n.eezy-topic-pill.is-active {\n  border-color: #0b1c2c;\n  box-shadow: 0 0 0 2px rgba(31, 111, 168, 0.22);\n}\n\n.eezy-topic-insight {\n  border-radius: 9px;\n  padding: 10px 12px;\n  background: #ffffff;\n  border: 1px solid #cbd5e1;\n  border-left: 4px solid #1f6fa8;\n  display: grid;\n  gap: 4px;\n  font-size: 12px;\n}\n\n.eezy-topic-insight.pos { border-left-color: #16a34a; background: #f0fdf4; }\n.eezy-topic-insight.neg { border-left-color: #dc2626; background: #fef2f2; }\n.eezy-topic-insight.mix { border-left-color: #d97706; background: #fffbeb; }\n\n.eezy-m-close {\n  width: 32px;\n  height: 32px;\n  border-radius: 9px;\n  border: 1px solid rgba(242, 228, 243, 0.35);\n  background: rgba(255, 255, 255, 0.14);\n  color: #ffffff;\n  font-size: 15px;\n  font-weight: 700;\n  cursor: pointer;\n  transition: background 0.15s ease, border-color 0.15s ease;\n}\n\n.eezy-m-close:hover { background: rgba(255, 255, 255, 0.26); border-color: #F2E4F3; }\n\n/* LQI Ring Breakdown (Screenshot 4) */\n.eezy-lqi-layout {\n  display: grid;\n  grid-template-columns: minmax(0, 1.3fr) minmax(0, 0.9fr);\n  gap: 16px;\n}\n\n.eezy-lqi-hero {\n  display: flex;\n  align-items: center;\n  gap: 16px;\n  padding: 14px 16px;\n  border-radius: 12px;\n  background: #f0fdf4;\n  border: 1px solid #bbf7d0;\n  box-shadow: 0 2px 8px rgba(15, 23, 42, 0.05);\n}\n\n.eezy-lqi-hero.is-high {\n  background: linear-gradient(135deg, #ecfdf5 0%, #ffffff 100%);\n  border-color: #86efac;\n}\n\n.eezy-lqi-hero.is-med {\n  background: linear-gradient(135deg, #fffbeb 0%, #ffffff 100%);\n  border-color: #fcd34d;\n}\n\n.eezy-lqi-hero.is-low {\n  background: linear-gradient(135deg, #fef2f2 0%, #ffffff 100%);\n  border-color: #fca5a5;\n}\n\n.eezy-ring {\n  width: 68px;\n  height: 68px;\n  border-radius: 50%;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  flex-shrink: 0;\n}\n\n.eezy-ring-inner {\n  width: 52px;\n  height: 52px;\n  border-radius: 50%;\n  background: #ffffff;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  font-size: 17px;\n  font-weight: 900;\n  color: #0f172a;\n}\n\n.eezy-snap-card {\n  border: 1px solid #D2A7C8;\n  border-radius: 12px;\n  padding: 14px;\n  background: #ffffff;\n  box-shadow: 0 4px 14px rgba(86, 48, 84, 0.06);\n  display: grid;\n  gap: 10px;\n}\n\n.eezy-snap-table {\n  display: grid;\n  border: 1px solid #E7D5E8;\n  border-radius: 9px;\n  overflow: hidden;\n  background: #FAF5FB;\n}\n\n.eezy-kv-row {\n  display: grid;\n  grid-template-columns: 108px minmax(0, 1fr);\n  align-items: center;\n  gap: 10px;\n  padding: 7px 11px;\n  border-bottom: 1px solid #F2E4F3;\n  font-size: 12px;\n  font-variant-numeric: tabular-nums;\n}\n\n.eezy-kv-row:last-child { border-bottom: 0; }\n.eezy-kv-row:nth-child(even) { background: #F7EEF7; }\n.eezy-kv-row span { color: #7D4A78; font-weight: 600; }\n.eezy-kv-row strong { color: #2E1A2E; text-align: right; overflow-wrap: anywhere; }\n\n.eezy-lqi-list {\n  display: grid;\n  border: 1px solid #D2A7C8;\n  border-radius: 12px;\n  overflow: hidden;\n  background: #ffffff;\n  box-shadow: 0 4px 14px rgba(86, 48, 84, 0.06);\n}\n\n.eezy-lqi-row {\n  display: grid;\n  grid-template-columns: 128px minmax(0, 1fr) 74px;\n  align-items: center;\n  gap: 10px;\n  padding: 9px 13px;\n  border-bottom: 1px solid #F2E4F3;\n  font-size: 12.5px;\n  font-variant-numeric: tabular-nums;\n}\n\n.eezy-lqi-row:last-child { border-bottom: 0; }\n.eezy-lqi-row:nth-child(even) { background: #FAF5FB; }\n.eezy-lqi-lbl { color: #2E1A2E; font-weight: 700; }\n.eezy-lqi-det { color: #563054; font-size: 12px; }\n.eezy-lqi-row .eezy-lqi-pill { justify-self: end; text-align: center; min-width: 58px; }\n\n/* Keyword Table (Screenshot 5) */\n.eezy-kw-toolbar {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 10px;\n  flex-wrap: wrap;\n}\n\n.eezy-kw-table-wrap {\n  border: 1px solid #d4dfec;\n  border-radius: 10px;\n  overflow-x: auto;\n  background: #ffffff;\n  box-shadow: 0 2px 8px rgba(15, 23, 42, 0.04);\n}\n\n.eezy-kw-table {\n  width: 100%;\n  border-collapse: collapse;\n  font-size: 12.5px;\n  font-variant-numeric: tabular-nums;\n}\n\n.eezy-kw-table th {\n  position: sticky;\n  top: 0;\n  background: #F7EEF7;\n  color: #2E1A2E;\n  font-size: 11px;\n  font-weight: 800;\n  letter-spacing: 0.04em;\n  text-transform: uppercase;\n  padding: 10px 12px;\n  text-align: left;\n  border-bottom: 1.5px solid #D2A7C8;\n  white-space: nowrap;\n}\n\n.eezy-kw-table td {\n  padding: 9px 12px;\n  border-bottom: 1px solid #F2E4F3;\n  vertical-align: middle;\n}\n\n.eezy-kw-table tbody tr:nth-child(even) td { background: #FAF5FB; }\n.eezy-kw-table tbody tr:hover td { background: #F2E4F3; }\n\n.eezy-rel-pill {\n  padding: 2px 9px;\n  border-radius: 999px;\n  font-size: 11px;\n  font-weight: 700;\n  background: #ecfdf5;\n  color: #047857;\n  border: 1px solid #a7f3d0;\n}\n\n.eezy-rel-pill.med {\n  background: #eff6ff;\n  color: #1d4ed8;\n  border-color: #bfdbfe;\n}\n\n.eezy-avail-pill {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  width: 22px;\n  height: 22px;\n  border-radius: 5px;\n  background: #dbeafe;\n  color: #1d4ed8;\n  font-size: 11px;\n  font-weight: 800;\n  margin-right: 4px;\n}\n\n.eezy-avail-pill.b { background: #e0e7ff; color: #4338ca; }\n.eezy-avail-pill.d { background: #dcfce7; color: #166534; }\n\n/* Delivery Timelines Table & Detail (Screenshot 2) */\n.eezy-deliv-kpis {\n  display: grid;\n  grid-template-columns: repeat(4, minmax(0, 1fr));\n  gap: 10px;\n}\n\n.eezy-dkpi {\n  padding: 11px 13px;\n  border-radius: 10px;\n  border: 1px solid #D2A7C8;\n  border-top: 3px solid #7D4A78;\n  background: #ffffff;\n  box-shadow: 0 2px 6px rgba(86, 48, 84, 0.06);\n  font-variant-numeric: tabular-nums;\n}\n\n.eezy-dkpi small {\n  display: block;\n  font-size: 10px;\n  font-weight: 700;\n  text-transform: uppercase;\n  color: #7D4A78;\n  margin-bottom: 3px;\n}\n\n.eezy-dkpi strong {\n  font-size: 15px;\n  color: #2E1A2E;\n}\n\n.eezy-city-grid {\n  display: grid;\n  grid-template-columns: repeat(auto-fill, minmax(195px, 1fr));\n  gap: 10px;\n}\n\n.eezy-city-card {\n  padding: 11px 12px;\n  border-radius: 10px;\n  border: 1px solid #e2e8f0;\n  background: #ffffff;\n  display: grid;\n  gap: 4px;\n  font-size: 12px;\n}\n\n.eezy-city-card.is-live {\n  border-color: #16a34a;\n  background: #f0fdf4;\n}\n\n/* Profit Calculator */\n.eezy-prof-grid {\n  display: grid;\n  grid-template-columns: 1fr 1fr;\n  gap: 16px;\n}\n\n.eezy-form-row {\n  display: grid;\n  grid-template-columns: 1fr 1fr;\n  gap: 10px;\n}\n\n.eezy-fld label {\n  display: block;\n  font-size: 11px;\n  font-weight: 700;\n  color: #475569;\n  margin-bottom: 4px;\n}\n\n.eezy-fld input,\n.eezy-fld select {\n  width: 100%;\n  box-sizing: border-box;\n  padding: 7px 10px;\n  border: 1px solid #cbd5e1;\n  border-radius: 7px;\n  font-size: 13px;\n  background: #fff;\n}\n\n.eezy-m-foot {\n  padding: 11px 20px;\n  border-top: 1px solid #E7D5E8;\n  background: #FAF5FB;\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 10px;\n  flex-wrap: wrap;\n}\n\n.eezy-ver-badge {\n  font-size: 11px;\n  font-weight: 800;\n  color: #563054;\n  background: #F2E4F3;\n  border: 1px solid #D2A7C8;\n  padding: 2px 8px;\n  border-radius: 999px;\n  font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;\n}\n\n/* Floating launcher pill (minimized) */\n#eezy-fab {\n  position: fixed;\n  right: 18px;\n  bottom: 18px;\n  z-index: 2147483640;\n  display: inline-flex;\n  align-items: center;\n  gap: 9px;\n  padding: 10px 15px;\n  border-radius: 999px;\n  color: #ffffff;\n  border: 2.5px solid transparent;\n  background:\n    linear-gradient(135deg, #2E1A2E 0%, #563054 100%) padding-box,\n    linear-gradient(135deg, #A56B9F 0%, #D2A7C8 55%, #10b981 100%) border-box;\n  box-shadow: 0 12px 28px rgba(46, 26, 46, 0.42);\n  font-family: -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, Arial, sans-serif;\n  font-size: 12.5px;\n  font-weight: 700;\n  cursor: pointer;\n  transition: transform 0.16s ease, box-shadow 0.18s ease;\n}\n\n#eezy-fab:hover {\n  transform: translateY(-2px) scale(1.02);\n  box-shadow: 0 16px 34px rgba(86, 48, 84, 0.48);\n}\n\n@media (max-width: 900px) {\n  .eezy-strip-grid { grid-template-columns: repeat(3, 1fr); }\n  .eezy-lqi-layout, .eezy-prof-grid { grid-template-columns: 1fr; }\n  .eezy-deliv-kpis { grid-template-columns: repeat(2, 1fr); }\n  .eezy-details-drawer { grid-template-columns: repeat(2, 1fr); }\n}\n\n/* Ads & PPC Analysis Tab */\n.eezy-ads-ctrl-bar {\n  display: grid;\n  grid-template-columns: repeat(4, minmax(0, 1fr));\n  gap: 10px;\n  padding: 13px 15px;\n  border-radius: 12px;\n  border: 1px solid #D2A7C8;\n  background: #ffffff;\n  box-shadow: 0 3px 10px rgba(86, 48, 84, 0.06);\n}\n\n.eezy-ads-banner {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 12px;\n  flex-wrap: wrap;\n  padding: 11px 14px;\n  border-radius: 11px;\n  background: linear-gradient(135deg, #FAF5FB 0%, #F2E4F3 100%);\n  border: 1px solid #D2A7C8;\n  border-left: 4px solid #563054;\n  font-size: 12px;\n  color: #2E1A2E;\n}\n\n.eezy-ads-camp-grid {\n  display: grid;\n  grid-template-columns: repeat(3, minmax(0, 1fr));\n  gap: 10px;\n}\n\n.eezy-ads-camp-card {\n  padding: 12px 14px;\n  border-radius: 11px;\n  border: 1px solid #D2A7C8;\n  background: #ffffff;\n  display: grid;\n  gap: 6px;\n  box-shadow: 0 3px 10px rgba(86, 48, 84, 0.05);\n}\n\n.eezy-ads-camp-top {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n}\n\n.eezy-ads-camp-share {\n  font-size: 10.5px;\n  font-weight: 800;\n  padding: 2px 8px;\n  border-radius: 999px;\n  background: #F2E4F3;\n  color: #563054;\n  border: 1px solid #D2A7C8;\n}\n\n.eezy-match-pill {\n  display: inline-flex;\n  align-items: center;\n  padding: 2px 8px;\n  border-radius: 999px;\n  font-size: 10.5px;\n  font-weight: 800;\n  letter-spacing: 0.02em;\n}\n\n.eezy-match-pill.exact { background: #ecfdf5; color: #065f46; border: 1px solid #a7f3d0; }\n.eezy-match-pill.phrase { background: #f3e8ff; color: #6b21a8; border: 1px solid #d8b4fe; }\n.eezy-match-pill.broad { background: #eff6ff; color: #1e40af; border: 1px solid #bfdbfe; }\n\n.eezy-ads-subgrid {\n  display: grid;\n  grid-template-columns: 1.25fr 1fr;\n  gap: 12px;\n}\n\n.eezy-ads-box {\n  padding: 13px 14px;\n  border-radius: 11px;\n  border: 1px solid #D2A7C8;\n  background: #ffffff;\n  display: grid;\n  gap: 8px;\n  align-content: start;\n}\n\n.eezy-ads-pat-list {\n  display: grid;\n  gap: 6px;\n  max-height: 220px;\n  overflow-y: auto;\n}\n\n.eezy-ads-pat-row {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  padding: 7px 10px;\n  border-radius: 8px;\n  background: #FAF5FB;\n  border: 1px solid #E7D5E8;\n  font-size: 11.5px;\n}\n\n.eezy-neg-wrap {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 5px;\n}\n\n.eezy-neg-chip {\n  padding: 2px 8px;\n  border-radius: 6px;\n  font-size: 11px;\n  font-weight: 600;\n  background: #fef2f2;\n  color: #991b1b;\n  border: 1px solid #fecaca;\n}\n\n@media (max-width: 900px) {\n  .eezy-ads-ctrl-bar,\n  .eezy-ads-camp-grid,\n  .eezy-ads-subgrid,\n  .eezy-adtype-grid {\n    grid-template-columns: 1fr;\n  }\n}\n\n.eezy-adtype-section {\n  border: 1px solid #D2A7C8;\n  border-radius: 12px;\n  padding: 12px 14px;\n  background: #FAF5FB;\n}\n\n.eezy-adtype-grid {\n  display: grid;\n  grid-template-columns: repeat(4, minmax(0, 1fr));\n  gap: 9px;\n}\n\n.eezy-adtype-card {\n  padding: 10px 11px;\n  border-radius: 10px;\n  border: 1px solid #E7D5E8;\n  background: #ffffff;\n  display: grid;\n  gap: 4px;\n}\n\n.eezy-adtype-card.is-detected {\n  border-color: #A56B9F;\n  box-shadow: 0 4px 12px rgba(86, 48, 84, 0.08);\n}\n\n.eezy-adtype-pill {\n  display: inline-flex;\n  align-items: center;\n  padding: 2px 7px;\n  border-radius: 999px;\n  font-size: 9.5px;\n  font-weight: 800;\n  background: #f1f5f9;\n  color: #475569;\n  border: 1px solid #cbd5e1;\n  white-space: nowrap;\n}\n\n.eezy-adtype-pill.is-live {\n  background: #ecfdf5;\n  color: #065f46;\n  border-color: #a7f3d0;\n}\n\n.eezy-sc-ads-bar {\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n  padding: 8px 10px;\n  border-top: 1px solid #E2CCE4;\n  background: #FAF4FC;\n}\n\n.eezy-sc-ads-bar.is-sponsored {\n  background: linear-gradient(180deg, #FEF9EC 0%, #F8ECF9 100%);\n  border-top: 1px solid #F3D19E;\n}\n\n.eezy-sc-ads-row {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 5px;\n}\n\n.eezy-sc-ads-chip {\n  font-size: 10.5px;\n  padding: 2px 7px;\n  border-radius: 6px;\n  background: #ffffff;\n  border: 1px solid #E2CCE4;\n  color: #2E1A2E;\n}\n\n.eezy-sc-ads-chip strong {\n  color: #563054;\n}\n\n.eezy-sc-ads-toggle {\n  width: 100%;\n  padding: 4px 8px;\n  border-radius: 7px;\n  border: 1px solid #D2A7C8;\n  background: #ffffff;\n  color: #563054;\n  font-size: 11px;\n  font-weight: 700;\n  cursor: pointer;\n  text-align: center;\n}\n\n.eezy-sc-ads-toggle:hover {\n  background: #563054;\n  border-color: #563054;\n  color: #ffffff;\n}\n\n.eezy-sc-ads-drawer {\n  padding: 9px 10px;\n  border-top: 1px dashed #D2A7C8;\n  background: #ffffff;\n  display: grid;\n  gap: 7px;\n}\n\n.eezy-sc-ads-drawer[hidden] {\n  display: none !important;\n}\n\n.eezy-sc-ads-meta {\n  display: flex;\n  flex-wrap: wrap;\n  justify-content: space-between;\n  gap: 4px 8px;\n  font-size: 10.5px;\n  color: #563054;\n}\n\n.eezy-sc-adtypes-row {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 4px;\n}\n\n.eezy-sc-kw-list {\n  border: 1px solid #E7D5E8;\n  border-radius: 8px;\n  overflow: hidden;\n  font-size: 10.5px;\n}\n\n.eezy-sc-kw-head,\n.eezy-sc-kw-item {\n  display: grid;\n  grid-template-columns: minmax(0, 1.8fr) auto auto auto;\n  gap: 6px;\n  align-items: center;\n  padding: 4px 7px;\n}\n\n.eezy-sc-kw-head {\n  background: #F5EAF6;\n  font-weight: 800;\n  font-size: 9.5px;\n  text-transform: uppercase;\n  color: #563054;\n}\n\n.eezy-sc-kw-item {\n  border-top: 1px solid #F3E8F4;\n  color: #2E1A2E;\n}\n\n.eezy-sc-kw-term {\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  font-weight: 600;\n}\n\n.eezy-sc-ads-note {\n  display: flex;\n  flex-wrap: wrap;\n  justify-content: space-between;\n  align-items: center;\n  gap: 6px;\n  font-size: 9.5px;\n  color: #64748b;\n}\n\n.eezy-sc-ads-note a {\n  font-weight: 800;\n  color: #563054;\n  text-decoration: none;\n}\n\n.eezy-sc-ads-note a:hover {\n  text-decoration: underline;\n}\n\n.eezy-bestseller-tag {\n  display: inline-flex;\n  align-items: center;\n  gap: 4px;\n  padding: 2px 8px;\n  border-radius: 999px;\n  background: linear-gradient(135deg, #c45500 0%, #e77600 100%);\n  color: #ffffff;\n  font-size: 10px;\n  font-weight: 800;\n  letter-spacing: 0.02em;\n  box-shadow: 0 2px 6px rgba(196, 85, 0, 0.28);\n  white-space: nowrap;\n}\n\n.eezy-trust-row {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 6px;\n  margin-top: 5px;\n}\n\n.eezy-trust-pill {\n  display: inline-flex;\n  align-items: center;\n  padding: 2px 8px;\n  border-radius: 999px;\n  font-size: 10.5px;\n  font-weight: 700;\n}\n\n.eezy-trust-pill.is-fact {\n  background: #ecfdf5;\n  color: #065f46;\n  border: 1px solid #a7f3d0;\n}\n\n.eezy-trust-pill.is-est {\n  background: #fffbeb;\n  color: #92400e;\n  border: 1px solid #fde68a;\n}\n\n.eezy-kw-src {\n  display: inline-block;\n  margin-left: 5px;\n  padding: 1px 5px;\n  border-radius: 4px;\n  background: #f3e8ff;\n  color: #6b21a8;\n  font-size: 9px;\n  font-weight: 700;\n  vertical-align: middle;\n}\n\n.eezy-spy-section {\n  border: 1.5px solid #D2A7C8;\n  border-radius: 12px;\n  padding: 12px 14px;\n  background: linear-gradient(180deg, #FFFDF7 0%, #FAF4FC 100%);\n}\n\n.eezy-spy-top {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  justify-content: space-between;\n  gap: 10px;\n}\n\n.eezy-spy-ctrl {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 6px;\n  align-items: center;\n}\n\n.eezy-spy-ctrl input {\n  padding: 6px 10px;\n  border: 1px solid #D2A7C8;\n  border-radius: 8px;\n  font-size: 12px;\n  min-width: 195px;\n  background: #ffffff;\n}\n\n.eezy-spy-badge {\n  display: inline-flex;\n  align-items: center;\n  padding: 2px 8px;\n  border-radius: 999px;\n  font-size: 10.5px;\n  font-weight: 800;\n  white-space: nowrap;\n}\n\n.eezy-spy-badge.is-ad {\n  background: #fef3c7;\n  color: #b45309;\n  border: 1px solid #fcd34d;\n}\n\n.eezy-spy-badge.is-org {\n  background: #eff6ff;\n  color: #1d4ed8;\n  border: 1px solid #bfdbfe;\n}\n\n.eezy-spy-badge.is-none {\n  background: #f1f5f9;\n  color: #64748b;\n  border: 1px solid #cbd5e1;\n}\n\n\n#eezy-login-backdrop {\n  position: fixed;\n  inset: 0;\n  z-index: 2147483647;\n  background: rgba(11, 28, 44, 0.56);\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  padding: 16px;\n  font-family: -apple-system, BlinkMacSystemFont, \"Segoe UI\", Roboto, Arial, sans-serif;\n}\n#eezy-login-card {\n  width: 100%;\n  max-width: 390px;\n  background: #ffffff;\n  border-radius: 14px;\n  overflow: hidden;\n  box-shadow: 0 24px 60px rgba(11, 28, 44, 0.35);\n  border: 1px solid #d7e2ed;\n  color: #0b1c2c;\n}\n#eezy-login-card .ezl-head {\n  background: linear-gradient(135deg, #2E1A2E 0%, #563054 55%, #7D4A78 100%);\n  color: #ffffff;\n  padding: 16px 18px;\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 10px;\n}\n#eezy-login-card .ezl-brand {\n  display: flex;\n  align-items: center;\n  gap: 10px;\n}\n#eezy-login-card .ezl-logo-pill {\n  background: #ffffff;\n  border-radius: 8px;\n  padding: 4px 8px;\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n}\n#eezy-login-card .ezl-logo-pill img {\n  height: 22px;\n  width: auto;\n  display: block;\n}\n#eezy-login-card .ezl-brand strong {\n  display: block;\n  font-size: 15px;\n  line-height: 1.2;\n}\n#eezy-login-card .ezl-brand small {\n  display: block;\n  font-size: 11px;\n  color: #cbd5e1;\n}\n#eezy-login-card .ezl-close {\n  background: rgba(255, 255, 255, 0.14);\n  border: 0;\n  color: #ffffff;\n  width: 28px;\n  height: 28px;\n  border-radius: 7px;\n  font-size: 18px;\n  line-height: 1;\n  cursor: pointer;\n}\n#eezy-login-card .ezl-close:hover {\n  background: rgba(255, 255, 255, 0.24);\n}\n#eezy-login-card .ezl-body {\n  padding: 18px;\n  display: grid;\n  gap: 11px;\n}\n#eezy-login-card label {\n  display: block;\n  font-size: 12px;\n  font-weight: 700;\n  color: #334155;\n  margin-bottom: 4px;\n}\n#eezy-login-card input {\n  width: 100%;\n  box-sizing: border-box;\n  padding: 9px 11px;\n  border: 1px solid #cbd5e1;\n  border-radius: 8px;\n  font-size: 13px;\n  color: #0b1c2c;\n  background: #ffffff;\n}\n#eezy-login-card input:focus {\n  outline: none;\n  border-color: #1f6fa8;\n  box-shadow: 0 0 0 3px rgba(31, 111, 168, 0.16);\n}\n#eezy-login-card .ezl-submit {\n  width: 100%;\n  padding: 10px 14px;\n  border: 0;\n  border-radius: 9px;\n  background: #1f6fa8;\n  color: #ffffff;\n  font-weight: 700;\n  font-size: 13px;\n  cursor: pointer;\n  margin-top: 2px;\n}\n#eezy-login-card .ezl-submit:hover:not(:disabled) {\n  background: #175987;\n}\n#eezy-login-card .ezl-submit:disabled {\n  opacity: 0.7;\n  cursor: wait;\n}\n#eezy-login-card .ezl-msg {\n  font-size: 12px;\n  padding: 8px 10px;\n  border-radius: 8px;\n  display: none;\n}\n#eezy-login-card .ezl-msg.err {\n  display: block;\n  background: #fef2f2;\n  color: #991b1b;\n  border: 1px solid #fecaca;\n}\n#eezy-login-card .ezl-msg.ok {\n  display: block;\n  background: #ecfdf5;\n  color: #065f46;\n  border: 1px solid #a7f3d0;\n}\n#eezy-login-card .ezl-foot {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  font-size: 11px;\n  color: #64748b;\n  padding-top: 6px;\n  border-top: 1px solid #e2e8f0;\n}\n#eezy-login-card .ezl-foot a {\n  color: #1f6fa8;\n  font-weight: 700;\n  text-decoration: none;\n}\n#eezy-login-card .ezl-logout {\n  width: 100%;\n  padding: 8px 12px;\n  border: 1px solid #fecaca;\n  background: #fef2f2;\n  color: #b91c1c;\n  border-radius: 8px;\n  font-weight: 700;\n  font-size: 12.5px;\n  cursor: pointer;\n}\n";
  if (typeof GM_addStyle === 'function') {
    GM_addStyle(FULL_CSS);
  } else {
    const st = document.createElement('style');
    st.textContent = FULL_CSS;
    document.head.appendChild(st);
  }

  // GM-backed storage shim mirroring chrome.storage.local + onChanged
  const storageListeners = [];
  const runtimeListeners = [];

  function notifyStorageChanges(changes) {
    storageListeners.forEach(fn => {
      try { fn(changes, 'local'); } catch (_) {}
    });
  }

  function gmGet(keys, cb) {
    const keyList = Array.isArray(keys) ? keys : typeof keys === 'string' ? [keys] : Object.keys(keys || {});
    const out = {};
    keyList.forEach(k => {
      const val = GM_getValue(k, undefined);
      if (val !== undefined) out[k] = val;
    });
    if (typeof cb === 'function') cb(out);
    return Promise.resolve(out);
  }

  function gmSet(obj, cb) {
    const changes = {};
    Object.keys(obj || {}).forEach(k => {
      const oldValue = GM_getValue(k, undefined);
      const newValue = obj[k];
      GM_setValue(k, newValue);
      changes[k] = { oldValue, newValue };
    });
    notifyStorageChanges(changes);
    if (typeof cb === 'function') cb();
    return Promise.resolve();
  }

  function gmRemove(keys, cb) {
    const keyList = Array.isArray(keys) ? keys : [keys];
    const changes = {};
    keyList.forEach(k => {
      const oldValue = GM_getValue(k, undefined);
      GM_deleteValue(k);
      changes[k] = { oldValue, newValue: undefined };
    });
    notifyStorageChanges(changes);
    if (typeof cb === 'function') cb();
    return Promise.resolve();
  }

  const chromeShim = {
    storage: {
      local: { get: gmGet, set: gmSet, remove: gmRemove },
      onChanged: { addListener: fn => storageListeners.push(fn) },
    },
    runtime: {
      lastError: null,
      onMessage: { addListener: fn => runtimeListeners.push(fn) },
    },
  };

  // GM_xmlhttpRequest fetch wrapper ONLY for Eezylife Render API (bypasses Amazon CSP/CORS)
  function eezyFetch(url, opts = {}) {
    const target = String(url || '');
    if (!target.startsWith(API_ORIGIN) || typeof GM_xmlhttpRequest !== 'function') {
      return window.fetch(url, opts);
    }
    return new Promise((resolve, reject) => {
      GM_xmlhttpRequest({
        method: opts.method || 'GET',
        url: target,
        headers: opts.headers || {},
        data: opts.body,
        onload: res => {
          const text = res.responseText || '';
          resolve({
            ok: res.status >= 200 && res.status < 300,
            status: res.status,
            text: () => Promise.resolve(text),
            json: () => {
              try {
                return Promise.resolve(JSON.parse(text || '{}'));
              } catch (e) {
                return Promise.reject(e);
              }
            },
          });
        },
        onerror: () => reject(new Error('Network error reaching Eezylife API.')),
        ontimeout: () => reject(new Error('Request timed out. Wait a moment if server is waking up.')),
      });
    });
  }

  // Built-in Eezylife Employee Login Modal right on Amazon.in
  function closeLoginModal() {
    document.getElementById('eezy-login-backdrop')?.remove();
  }

  function openLoginModal() {
    closeLoginModal();
    const user = GM_getValue('eezyUser', null);
    const token = GM_getValue('eezyToken', '');

    const bg = document.createElement('div');
    bg.id = 'eezy-login-backdrop';
    bg.addEventListener('mousedown', e => {
      if (e.target === bg) closeLoginModal();
    });

    const card = document.createElement('div');
    card.id = 'eezy-login-card';
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-modal', 'true');

    if (token && user) {
      const safeName = String(user.name || 'Employee').replace(/</g, '&lt;');
      const safeEmail = String(user.email || '').replace(/</g, '&lt;');
      card.innerHTML = `
        <div class="ezl-head">
          <div class="ezl-brand">
            <span class="ezl-logo-pill"><img src="${LOGO_DATA_URI}" alt="Eezylife Systems" /></span>
            <div><strong>Seller Audit</strong><small>Signed in · Company Access Active</small></div>
          </div>
          <button type="button" class="ezl-close" aria-label="Close">&times;</button>
        </div>
        <div class="ezl-body">
          <div style="padding:10px 12px;border:1px solid #e2e8f0;border-radius:9px;background:#f8fafc;">
            <strong style="display:block;font-size:13.5px;">${safeName}</strong>
            <span style="font-size:12px;color:#64748b;">${safeEmail}</span>
          </div>
          <button type="button" class="ezl-logout" id="ezl-logout-btn">Sign Out of Eezylife</button>
          <div class="ezl-foot">
            <span>Eezylife Systems · v${EXT_VERSION}</span>
            <a href="https://eezylife-training-hub.vercel.app" target="_blank" rel="noreferrer">Open Hub ↗</a>
          </div>
        </div>
      `;
      bg.appendChild(card);
      document.body.appendChild(bg);
      card.querySelector('.ezl-close').onclick = closeLoginModal;
      card.querySelector('#ezl-logout-btn').onclick = () => {
        gmRemove(['eezyToken', 'eezyUser']);
        closeLoginModal();
      };
      return;
    }

    card.innerHTML = `
      <div class="ezl-head">
        <div class="ezl-brand">
          <span class="ezl-logo-pill"><img src="${LOGO_DATA_URI}" alt="Eezylife Systems" /></span>
          <div><strong>Seller Audit</strong><small>Company-Only Employee Sign In</small></div>
        </div>
        <button type="button" class="ezl-close" aria-label="Close">&times;</button>
      </div>
      <form class="ezl-body" id="ezl-login-form">
        <div>
          <label for="ezl-email">Eezylife Work Email</label>
          <input id="ezl-email" type="email" required placeholder="name@eezylife.in" autocomplete="username" />
        </div>
        <div>
          <label for="ezl-password">Password</label>
          <input id="ezl-password" type="password" required placeholder="Enter your password" autocomplete="current-password" />
        </div>
        <div id="ezl-msg" class="ezl-msg"></div>
        <button type="submit" class="ezl-submit" id="ezl-submit-btn">Sign In &amp; Unlock Amazon.in Audit</button>
        <div class="ezl-foot">
          <span>Use your Eezylife Systems login</span>
          <a href="https://eezylife-training-hub.vercel.app" target="_blank" rel="noreferrer">Open Hub ↗</a>
        </div>
      </form>
    `;
    bg.appendChild(card);
    document.body.appendChild(bg);

    card.querySelector('.ezl-close').onclick = closeLoginModal;
    const emailInput = card.querySelector('#ezl-email');
    const passInput = card.querySelector('#ezl-password');
    const msgEl = card.querySelector('#ezl-msg');
    const btn = card.querySelector('#ezl-submit-btn');
    setTimeout(() => emailInput?.focus(), 40);

    const onKey = e => {
      if (e.key === 'Escape') {
        closeLoginModal();
        window.removeEventListener('keydown', onKey);
      }
    };
    window.addEventListener('keydown', onKey);

    card.querySelector('#ezl-login-form').addEventListener('submit', async e => {
      e.preventDefault();
      const email = emailInput.value.trim();
      const password = passInput.value;
      if (!email || !password) {
        msgEl.textContent = 'Enter your Eezylife email and password.';
        msgEl.className = 'ezl-msg err';
        return;
      }
      btn.disabled = true;
      btn.textContent = 'Signing in…';
      msgEl.className = 'ezl-msg';
      try {
        const res = await eezyFetch(API_BASE + '/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password, client: 'extension' }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Invalid email or password.');
        gmSet({ eezyToken: data.token, eezyUser: data.user, eezyEnabled: true });
        eezyFetch(API_BASE + '/amazon/ext-ping', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + data.token },
          body: JSON.stringify({ version: '2.0.47', source: 'userscript', isAudit: false }),
        }).catch(() => {});
        msgEl.textContent = 'Signed in! Unlocking Amazon.in audit suite…';
        msgEl.className = 'ezl-msg ok';
        setTimeout(closeLoginModal, 500);
      } catch (err) {
        msgEl.textContent = err.message || 'Sign in failed. Please try again.';
        msgEl.className = 'ezl-msg err';
        btn.disabled = false;
        btn.textContent = 'Sign In & Unlock Amazon.in Audit';
      }
    });
  }

  window.__EEZY_SOURCE__ = 'userscript';
  window.__EEZY_VERSION__ = '2.0.47';
  window.__EEZY_OPEN_LOGIN__ = openLoginModal;

  function injectCssString(cssStr) {
    if (!cssStr) return;
    if (typeof GM_addStyle === 'function') {
      GM_addStyle(cssStr);
    } else {
      const st = document.createElement('style');
      st.textContent = cssStr;
      document.head.appendChild(st);
    }
  }

  if (typeof GM_registerMenuCommand === 'function') {
    GM_registerMenuCommand('Eezylife: Sign In / Account', openLoginModal);
    GM_registerMenuCommand('Eezylife: Sign Out', () => gmRemove(['eezyToken', 'eezyUser']));
  }

  // Run cached cloud payload if newer than bundled version; otherwise run bundled script immediately
  const cachedCloud = GM_getValue('eezyCloudPayload', null);
  let ranCloud = false;
  if (cachedCloud && cachedCloud.version && cachedCloud.code && cmpCloudVer(cachedCloud.version, '2.0.47') > 0) {
    try {
      if (cachedCloud.css) injectCssString(cachedCloud.css);
      window.__EEZY_VERSION__ = cachedCloud.version;
      const runner = new Function('chrome', 'fetch', 'window', 'document', cachedCloud.code);
      runner(chromeShim, eezyFetch, window, document);
      ranCloud = true;
    } catch (_) {
      window.__EEZY_VERSION__ = '2.0.47';
      ranCloud = false;
    }
  }

  if (!ranCloud) {
    // Real geographic India states SVG data (@svg-maps/india, CC-BY-4.0)
// Real geographic India states SVG paths derived from @svg-maps/india (CC-BY-4.0, Victor Cazanave)
window.__EEZY_INDIA_MAP__ = {"viewBox":"0 0 612 696","states":[{"code":"AN","name":"Andaman and Nicobar Islands","d":"m 537,685 0,0 1,0 0,2 1,2 -1,0 1,1 -1,0 0,1 0,2 0,0 -1,0 -1,1 0,0 0,-1 -1,0 0,-1 -1,-1 0,-1 -1,-1 -1,0 0,-2 0,0 0,0 1,-1 1,0 1,-1 1,0 0,-1 1,0 z m -3,-4 1,2 -2,2 -1,-1 0,-1 2,0 0,-1 z m -7,-12 1,0 0,1 0,0 1,1 0,1 -1,-1 -1,0 0,-1 0,0 -1,0 0,-1 1,0 z m 4,0 1,1 0,1 -1,-1 1,-1 0,1 0,-1 z m 1,-2 0,2 -1,-2 0,0 z m -1,-2 0,1 -1,1 1,1 0,1 0,0 0,0 0,1 0,-1 0,0 0,-1 0,0 0,-1 -1,1 0,-1 -1,-1 0,-1 2,-1 z m -6,-1 0,1 0,-1 0,0 z m -2,-2 0,0 0,1 2,1 0,0 -2,-1 -1,-1 0,-1 1,0 z m -2,-2 0,1 0,0 0,-1 z m 12,-2 1,2 0,0 0,1 0,-3 z m -17,-14 1,1 1,0 -1,0 0,1 -1,0 -1,0 0,-2 1,0 0,-1 0,0 z m -6,-35 0,1 0,0 1,0 0,1 1,0 0,2 -1,1 1,1 -1,1 -2,-1 -1,0 1,-2 -1,-1 0,-2 0,0 1,-2 1,-1 0,0 0,-1 z m 3,-13 1,2 -1,1 1,0 0,0 -2,1 0,0 0,-1 1,0 0,-1 1,-1 z m -1,-1 0,0 0,-1 0,1 z m -8,-1 1,0 0,1 -1,0 0,-1 z m 7,0 1,0 -1,1 0,-1 z m 10,-5 1,0 0,0 -1,0 0,0 z m -1,-4 0,0 1,1 1,2 0,0 -1,-1 -1,0 -1,-1 1,-1 0,0 z m 0,-1 0,1 -1,-1 0,-1 1,0 z m 1,-1 0,2 -1,-1 0,-1 -1,-1 1,0 0,1 0,-1 z m 1,-1 1,1 0,1 -1,-1 1,-2 z m -8,-1 0,2 1,0 -1,2 1,1 0,1 0,0 0,1 1,0 -1,1 0,2 0,-2 1,0 0,1 -1,4 0,0 0,0 -1,0 0,1 -1,0 0,1 0,0 0,0 1,-1 0,-1 1,0 -1,4 0,-1 -1,0 0,-1 -1,0 0,-1 1,0 0,0 0,0 0,0 0,-2 -1,1 0,-3 0,0 0,0 1,-2 1,1 0,0 0,1 0,0 0,-5 2,-3 z m 1,0 0,0 0,1 -1,0 0,-1 z m 3,-1 0,1 0,0 0,0 0,-1 0,0 z m 4,0 0,1 0,0 0,1 -1,-1 0,-1 z m -3,0 0,1 0,-1 1,0 0,-1 0,1 z m -3,-1 1,0 1,0 0,1 -1,0 0,1 -1,0 0,1 -1,0 0,1 0,1 -1,1 -1,-1 1,-3 -1,0 0,-1 0,0 0,0 0,-1 z m 22,0 1,1 0,1 -1,0 0,-1 1,-1 z m -19,-2 0,1 0,0 0,-1 1,0 z m -5,-9 0,2 0,-2 0,-1 z m 4,-2 0,0 0,1 0,0 1,2 0,1 1,1 0,1 0,3 -1,0 0,0 1,0 -1,1 0,1 -2,0 1,2 -1,0 -1,0 0,1 -1,0 0,-1 0,-6 0,0 0,0 1,-1 -1,0 0,-1 0,-2 0,0 2,-2 1,1 0,0 1,0 0,0 1,-1 z m -4,-2 1,0 0,2 0,1 -1,0 0,0 0,1 0,-2 0,-2 1,-1 z m 7,0 -1,1 0,1 -1,0 0,-1 0,0 1,-1 z m 0,-12 0,1 0,2 0,1 0,0 0,0 0,1 1,1 -1,1 -1,-1 -1,0 0,1 0,-1 0,0 1,1 0,1 1,0 0,0 0,0 -1,2 0,2 -1,1 -1,0 0,0 -1,-1 0,0 0,1 1,1 -1,1 0,-1 -1,0 -1,1 0,1 0,0 -1,0 0,0 -1,-1 -10e-4,-2 1,0 0,-1 -1,0 0,-2 1,0 0,-1 1,0 -1,0 0,-2 1,0 -1,0 0,-1 0,0 0,-1 1,0 0,0 1,0 0,-1 0,-1 1,-1 0,-1 1,0 1,0 0,-1 0,1 0,-1 z m 0,-2 0,1 -1,-1 1,0 z m 13,-27 -1,1 0,-1 1,-1 z"},{"code":"AP","name":"Andhra Pradesh","d":"m 295,482 0,0 0,0 0,0 z m 1,0 0,2 -1,-1 0,-1 1,-1 z m -1,0 0,-1 0,0 -1,0 0,-1 -1,1 2,1 0,0 0,1 0,0 1,2 -8,4 -5,2 -4,-1 -3,0 -3,1 -3,6 0,1 -3,3 0,0 0,1 -1,1 -3,0 -1,-1 0,-1 0,0 0,-1 -2,-1 -3,1 -2,1 -2,1 -1,2 -1,4 -2,3 -1,5 1,8 2,3 -1,10 2,7 0,4 2,4 -3,-6 -1,0 0,2 -1,-1 0,-1 0,0 -1,2 2,2 2,0 2,1 0,0 0,1 -1,0 -1,-2 -2,0 -2,-1 -2,0 0,0 1,0 0,0 -1,0 0,1 -1,0 0,1 -1,0 0,1 -1,1 -2,1 -1,0 0,0 -1,0 -1,1 1,1 -1,1 0,-1 -1,0 0,-1 0,0 0,-1 -2,1 -1,0 0,-1 -2,0 -1,0 1,0 0,1 1,0 0,0 0,0 0,0 -2,1 0,1 -1,1 -1,-1 -1,0 -10e-4,1 -1,0 -1,2 -2,0 -2,-1 -1,0 0,1 1,0 -1,0 0,-1 -3,1 -1,0 0,1 -1,0 -1,1 1,1 0,0 -1,3 -1,1 0,1 0,0 0,-1 0,0 0,0 0,0 0,0 0,0 0,1 -1,0 0,1 -2,0 -2,-1 -1,-1 -2,0 1,-1 0,-1 0,0 0,-2 1,0 1,-2 1,1 1,0 0,-1 1,0 0,-1 1,0 0,-1 1,0 0,0 1,-1 -1,-1 1,0 0,-1 0,-1 -1,1 -1,-1 -1,0 0,0 -1,0 -1,0 1,0 -1,0 1,-5 -3,0 -1,1 0,-1 -1,0 0,-1 -2,0 0,-1 0,0 1,0 0,-1 -1,-1 1,-1 0,-1 -2,-1 0,1 -1,0 0,1 0,0 0,-1 1,0 0,-1 -1,1 -1,-1 -1,0 0,1 0,1 -1,1 0,0 -1,0 0,1 0,-1 -1,0 0,-1 0,0 -1,0 1,0 0,0 -1,0 -1,1 -1,-1 0,1 -1,0 0,1 -1,0 0,-3 -1,0 0,-1 -1,0 -1,0 0,-1 -1,0 0,-1 0,1 0,0 -1,0 0,-1 0,0 0,1 -1,0 1,1 0,1 -1,0 -1,0 -1,-1 0,1 0,0 -1,-2 1,-2 1,0 0,-1 -2,-2 1,-1 -1,-1 -1,0 0,-1 1,0 0,-1 2,0 0,2 0,1 2,0 1,1 3,-1 1,1 0,2 1,0 0,0 1,-1 0,-1 0,-1 -1,0 0,-1 -1,0 1,-2 0,0 -1,0 0,-1 1,0 0,-1 2,0 0,-3 -1,0 0,-1 -1,0 0,1 1,2 -1,0 -1,-1 0,-1 -2,0 0,-1 -1,0 -2,-1 -1,1 0,2 -1,0 -1,-1 -2,0 0,-1 1,0 -1,-1 0,-1 1,-1 1,0 0,-1 1,-1 -2,0 -1,-1 -1,0 -1,-2 1,-3 0,-1 1,-1 0,-3 -1,0 -1,0 0,-1 0,-1 0,0 2,1 2,0 0,0 1,0 0,1 1,0 2,-3 0,0 1,0 0,-1 -1,-1 1,-1 0,-1 -1,0 0,-1 -1,0 -1,-2 -1,-1 0,0 1,0 0,-3 1,0 1,1 0,-1 -2,-2 0,-2 -1,0 1,-1 2,-1 2,0 5,1 0,0 2,0 1,1 1,0 2,0 2,-1 2,1 1,-1 1,1 1,0 0,0 1,0 0,-1 1,-1 0,-2 1,0 2,-1 3,1 1,-1 2,2 1,0 1,-1 0,-2 1,0 0,1 1,0 0,-2 0,0 2,-1 3,1 1,0 0,-6 1,-1 3,0 1,-1 3,-1 3,-1 1,1 1,0 1,1 1,0 2,-2 0,-1 -1,-1 -1,0 0,-1 1,-1 2,0 1,-1 0,1 1,0 1,1 0,2 1,0 0,1 1,-1 1,1 0,1 2,1 1,-1 -1,-1 0,-1 0,0 0,-1 -2,0 0,1 -3,-1 1,-1 0,-1 1,0 1,1 1,0 1,-1 0,-1 1,-1 2,1 0,1 2,0 2,1 1,-1 0,-2 1,0 0,-1 2,0 1,-1 2,0 0,-2 2,0 1,-2 1,1 1,0 2,-2 0,-2 0,-1 0,0 1,-2 0,-1 4,-2 0,0 -1,-1 0,0 1,-1 3,-1 2,-1 3,0 0,1 1,1 1,0 0,-1 1,0 0,1 1,0 0,-2 1,0 0,0 -1,-1 1,0 0,-1 1,0 0,-1 -1,0 1,-1 0,-1 2,-3 1,1 1,0 0,2 0,0 0,1 1,0 0,0 -1,1 0,1 1,1 1,-1 2,-1 1,-1 0,-1 0,0 1,1 1,0 0,1 1,0 2,-1 1,0 0,-1 0,0 0,-1 2,-2 -1,0 0,0 1,0 -1,0 0,-1 1,0 2,-3 1,1 0,1 0,-1 1,0 0,-1 2,0 0,-1 1,0 0,-1 -1,-1 1,0 -1,-1 0,1 0,-2 1,0 1,0 1,1 0,-1 1,0 0,0 0,-1 0,0 0,1 0,0 0,1 0,0 0,0 1,0 0,-2 1,1 1,-1 0,-1 1,-1 2,3 1,0 0,1 1,1 1,0 -1,-2 1,-1 2,4 1,0 2,0 1,1 1,0 1,-1 4,0 0,-2 1,0 0,0 0,0 1,0 0,0 1,0 1,-1 0,-1 1,-1 -1,-1 1,1 0,-1 2,-1 0,1 1,-1 1,0 0,-1 -1,0 -1,-1 1,0 0,-1 1,0 0,1 1,1 0,0 1,1 -4,4 -1,2 -2,2 -2,3 -5,5 0,1 -8,4 -3,2 -1,2 -2,2 0,1 -1,2 -3,3 -13,6 -5,4 -1,2 -1,2 0,0 0,1 1,1 1,0 0,2 -1,1 z"},{"code":"AR","name":"Arunachal Pradesh","d":"m 586,193 1,1 0,1 1,2 1,0 1,-1 1,1 -1,2 -2,0 -2,2 -1,0 1,1 1,2 -1,1 0,1 2,-1 2,-2 2,0 2,-1 -1,2 0,1 1,0 0,2 2,3 -1,1 -2,1 0,1 -1,1 -1,0 0,1 -1,0 -1,1 1,1 -2,2 1,1 1,0 1,1 0,0 1,-2 1,0 1,-1 2,0 2,1 0,1 2,0 1,0 1,1 1,1 2,-1 2,2 2,1 2,2 -1,0 -1,1 0,1 -1,1 1,0 0,1 1,0 -1,1 0,2 -1,0 0,-1 -1,0 -3,3 0,1 -1,0 -1,2 -1,0 -1,1 1,2 -1,2 5,8 -1,1 -1,0 -1,0 -2,-1 -2,-1 0,-1 1,0 0,-1 0,0 -1,-2 -2,-1 0,0 -2,0 -2,2 -1,0 -5,1 -4,2 -2,3 -1,1 -1,0 -2,3 -1,-1 -1,2 -2,0 -2,3 -3,1 -1,-1 0,0 0,-1 1,-1 -1,0 0,-1 -1,0 1,-1 -1,-4 0,0 1,0 2,-2 2,-1 0,-2 1,-1 2,1 5,-1 1,0 1,1 0,-1 2,-2 -1,-2 0,0 0,0 -1,0 0,1 0,-1 0,1 0,0 1,-2 0,-1 -1,0 0,-1 -1,0 0,-1 0,-1 0,0 -1,-1 1,0 0,0 1,-1 2,-2 1,-2 -3,0 -5,0 -2,2 -3,1 -1,-1 -6,2 -4,1 0,1 -1,0 -1,1 -1,0 0,0 -5,2 -1,-1 -1,1 -1,-1 0,0 0,-1 -1,1 1,1 0,1 -2,1 -2,3 -2,2 -3,4 1,0 0,1 -1,0 -2,2 -4,1 -3,-1 -7,1 -2,-1 0,0 -1,-1 -4,-1 0,0 0,1 -1,1 -3,0 -1,1 -1,0 -2,1 -4,0 0,0 0,-3 -1,-1 0,-2 1,-1 -1,-1 1,0 0,0 -1,-1 0,-2 -1,-2 -2,0 -2,-1 -3,0 -1,-1 -1,0 -2,-2 0,-1 0,-1 1,-2 0,-1 0,-1 -1,0 -1,0 0,-1 2,0 1,1 2,0 1,2 1,1 1,-1 1,0 3,-2 1,0 1,2 1,0 1,-1 1,0 1,-1 1,0 1,-1 1,-1 1,-2 -2,-2 1,-1 2,-2 1,1 1,-1 1,-1 1,1 1,-1 0,-1 4,-1 0,-2 -1,-1 2,-2 1,-1 0,-1 1,0 0,-1 2,-1 1,1 0,-1 1,1 2,0 2,-1 1,0 1,-1 2,1 2,-2 0,-1 0,-1 3,-3 1,-3 2,-2 1,0 0,-1 1,-1 3,0 1,-3 2,1 1,2 0,2 2,0 3,1 -1,-1 2,1 0,1 3,0 0,1 3,1 1,0 1,-1 0,-2 1,0 0,-2 1,0 0,-1 1,0 3,-3 0,0 2,-1 2,0 3,-2 z"},{"code":"AS","name":"Assam","d":"m 454,283 0,1 -1,0 0,0 0,-2 z m 47,-32 4,0 2,-1 1,0 1,-1 3,0 1,-1 0,-1 0,0 4,1 1,1 0,0 2,1 7,-1 3,1 4,-1 2,-2 1,0 0,-1 -1,0 3,-4 2,-2 2,-3 2,-1 0,-1 -1,-1 1,-1 0,1 0,0 1,1 1,-1 1,1 5,-2 0,0 1,0 1,-1 1,0 0,-1 4,-1 6,-2 1,1 3,-1 2,-2 5,0 3,0 -1,2 -2,2 -1,1 0,0 -1,0 1,1 0,0 0,1 0,1 1,0 0,1 1,0 0,1 -1,2 0,0 0,-1 0,1 0,-1 1,0 0,0 0,0 1,2 -2,2 0,1 -1,-1 -1,0 -5,1 -2,-1 -1,1 0,2 -2,1 -2,2 -1,0 0,0 -2,2 -2,1 -1,0 -1,-1 -1,0 -2,3 -2,2 -1,0 -1,0 -1,1 -1,0 -2,1 0,1 -1,0 0,2 -1,1 -1,1 0,0 0,-2 0,0 -2,2 0,3 -1,0 -2,4 0,2 -1,2 1,2 -1,1 -1,1 -1,0 -1,1 0,-1 0,-1 -1,-1 0,1 -1,1 0,1 -3,2 -2,2 -2,1 -2,2 1,2 1,1 0,1 -1,1 0,1 0,0 -2,1 -1,3 -1,1 -1,0 0,1 0,2 0,0 0,0 -1,1 -1,0 0,1 -1,0 -1,-1 0,0 0,2 -1,1 1,1 -1,2 1,0 -1,0 0,0 -1,1 0,2 -1,0 0,0 -1,0 -1,0 0,0 -1,0 -1,1 -1,-3 -2,4 -1,1 0,2 -1,0 0,2 -1,0 0,0 -1,0 0,-2 -3,0 0,0 -2,0 1,-3 -1,-2 0,-1 0,0 0,-4 1,-2 -1,-4 1,0 2,2 1,0 0,-1 1,0 0,-1 0,-1 0,0 0,0 0,0 0,0 -1,0 0,-1 0,0 1,0 0,-2 1,0 0,-1 2,1 1,-1 3,-1 -1,-1 1,-1 0,-1 0,0 0,-1 0,0 -1,-1 0,0 0,-1 -1,0 0,-1 -1,0 2,-2 0,-1 -1,1 -1,0 0,-1 -1,0 -1,-1 -1,0 0,-1 -1,-1 -1,1 -2,0 -1,1 0,-3 1,-1 1,-1 -1,0 0,-1 3,-3 -1,0 -1,0 -1,1 -2,0 -1,0 -1,1 -1,-1 0,-1 -1,0 -2,1 0,2 -1,1 -1,-1 1,-1 0,-1 -1,0 -2,3 1,0 -1,1 1,0 0,-1 0,0 -2,1 -1,0 -2,0 -1,2 -1,1 -1,0 0,-1 0,-2 -3,1 0,0 1,-1 -1,0 -1,1 1,-2 -1,0 -1,-1 -1,0 0,1 -1,-1 -1,0 -1,0 -1,1 -1,0 0,-1 -1,0 -1,1 0,0 0,-1 -1,-1 -1,1 0,-1 -1,-1 -1,1 -1,-1 -1,0 -1,1 -3,1 -1,0 -2,2 0,0 0,0 -1,1 0,1 0,1 -1,0 3,3 -3,1 0,0 0,-2 -1,-2 0,-1 -1,-1 2,-3 -1,0 0,0 1,0 -1,-1 0,1 0,0 0,-1 -1,0 1,0 0,-1 -1,-1 0,0 0,-1 -1,0 0,0 0,0 -1,0 1,-1 -1,0 1,0 -1,-1 0,0 0,0 0,-1 1,0 0,-1 1,0 0,-1 2,-1 0,0 0,0 1,-1 0,-1 0,-2 0,0 0,-1 0,-1 0,-1 0,0 0,-1 2,0 4,-1 1,0 0,-1 1,-1 2,0 1,-1 1,0 3,2 3,1 7,0 1,-1 3,0 2,1 2,-1 2,1 3,-1 1,0 2,-1 1,-1 1,0 2,1 1,0 1,0 0,-1 z"},{"code":"BR","name":"Bihar","d":"m 417,260 0,0 0,0 0,0 z m -83,-23 1,0 0,1 1,0 0,1 1,0 1,2 7,1 1,3 0,3 -1,1 2,1 0,0 0,1 1,-1 1,1 1,0 0,0 0,1 2,1 -1,1 4,0 0,1 1,1 3,0 2,-1 1,0 4,-2 2,2 0,3 2,1 1,0 0,1 2,-1 0,-1 1,0 2,1 0,1 1,0 1,1 1,-1 2,0 5,2 1,1 3,2 1,-1 1,0 1,-1 0,-1 1,0 0,-1 2,0 1,-1 1,0 0,3 1,1 2,0 0,1 1,0 1,1 1,-1 2,-1 3,1 1,0 1,-1 1,1 1,0 0,-1 1,1 1,-1 1,2 1,1 0,1 1,0 0,-1 1,-1 0,-2 0,0 1,1 0,-1 1,0 0,0 -1,1 0,0 1,0 0,1 1,1 -1,1 0,0 1,0 1,1 -2,2 -1,1 -2,2 -1,0 -1,1 -1,0 0,2 -1,0 0,0 0,-1 -1,1 0,3 -1,1 0,1 2,0 -1,1 1,0 0,1 1,0 1,1 2,1 0,1 0,0 -1,1 0,1 1,1 0,1 -1,0 0,-1 0,0 0,0 0,-1 -1,0 -1,1 0,0 0,1 -1,0 -1,1 -1,0 0,1 0,1 0,0 0,1 2,1 -1,1 0,1 -1,0 0,0 0,-1 -2,0 0,-1 -2,0 -1,-1 -1,0 0,1 -1,0 0,1 0,1 0,1 -2,-1 0,1 -1,0 -1,3 -1,0 -1,0 -1,2 0,3 0,1 -1,0 -1,1 0,0 -1,4 -3,-1 -1,1 0,1 -1,-1 0,0 0,0 -1,0 0,-1 -1,-1 -1,0 0,1 -1,0 -1,-1 -1,2 -1,0 0,2 0,0 0,1 -1,0 -1,-1 -1,0 1,-1 0,-1 0,-1 -1,0 -1,-1 0,1 -1,0 0,-2 -1,-1 -1,0 0,-1 -2,1 -2,-2 -2,0 -1,-1 -1,3 -1,1 0,2 -2,0 0,1 -1,-10e-4 0,1 -1,-1 -4,1 0,1 -3,1 0,1 -2,1 -1,0 0,-1 0,1 -1,0 0,1 -1,0 0,-2 -1,0 0,-1 -1,0 -2,2 0,1 -2,0 0,1 -1,0 0,1 -1,1 -1,-1 -1,0 0,-1 -1,-1 -1,0 0,-1 0,0 -1,0 0,-1 1,-1 -1,-1 0,0 0,0 0,0 0,-1 0,0 -1,0 0,0 0,1 -1,-1 0,1 -1,1 -1,-3 -1,-1 -1,2 -1,0 -3,1 -5,-1 0,0 1,-2 -1,-1 0,-1 -1,-1 0,-1 -1,0 -1,-1 0,-1 -1,-1 0,-3 -1,0 1,-2 0,-1 0,0 1,0 0,-1 1,0 2,-2 1,0 1,0 1,-1 1,0 0,0 0,0 0,0 1,-1 1,1 1,-1 0,0 1,0 -1,-1 1,0 1,-2 3,-2 0,-1 1,-1 1,0 1,1 0,1 2,0 0,0 1,0 0,-2 1,0 0,1 1,0 1,1 1,0 0,-1 0,1 0,0 0,-1 2,0 -1,-1 0,-1 -1,-1 -1,0 0,-1 -2,0 0,-1 -1,-1 -1,0 -2,-1 -1,0 0,-1 -2,-2 -1,0 -1,-1 0,-2 1,0 1,-1 1,0 0,-2 0,-1 -2,0 -1,-1 -1,0 -2,0 0,-2 1,0 0,-1 2,0 1,-1 0,-1 4,1 3,-1 0,-1 -2,0 -1,-2 -1,1 0,0 0,0 1,-1 0,-1 -1,0 -1,1 -1,0 0,-1 -1,0 0,1 -1,0 0,-1 0,0 0,0 0,-2 -1,-1 1,-1 -2,0 1,-3 -1,-1 -1,-1 1,-1 0,0 -1,0 -1,0 1,-1 0,0 1,-1 -1,0 0,-1 1,0 2,0 1,-1 0,-1 0,0 z"},{"code":"CH","name":"Chandigarh","d":"m 181,161 -1,0 -1,-1 -1,-2 1,-1 0,1 1,0 0,0 1,0 0,0 z"},{"code":"CT","name":"Chhattisgarh","d":"m 317,317 2,0 0,1 1,0 1,3 1,0 0,0 3,1 1,2 0,2 1,2 3,1 0,-1 1,0 0,2 -1,2 0,2 1,1 1,0 1,1 -1,4 2,1 0,3 1,-1 1,1 1,0 0,1 2,0 0,1 0,2 -1,0 -1,2 -1,0 -1,1 0,2 -1,1 -1,0 -2,2 0,1 0,0 0,0 0,0 1,1 -1,2 -3,1 -2,2 -1,0 -1,0 -2,3 1,1 -1,0 0,2 0,1 1,0 -1,1 0,1 -1,0 0,1 -1,0 0,1 0,1 -1,2 1,1 -1,0 0,-1 -1,1 -1,3 0,1 1,1 0,1 -1,0 -2,-1 0,1 0,1 -1,1 -1,3 -1,1 -2,0 -2,-1 -2,1 -1,0 0,0 -1,0 -2,0 0,1 -1,1 0,1 -1,2 -1,1 -1,2 -1,0 0,-1 -1,0 0,3 1,3 -1,2 1,1 0,1 0,0 0,1 -1,2 1,1 -1,0 0,1 -1,1 0,2 4,2 1,0 2,0 0,2 0,1 0,1 -1,0 -1,1 0,-1 0,-1 -3,-1 -1,0 -1,1 -2,-4 -1,0 -3,-2 -1,1 -2,-2 -2,1 -1,2 0,1 2,1 0,1 2,0 0,2 0,4 0,1 1,0 1,2 1,0 0,1 -1,0 1,1 -1,1 1,2 0,1 1,0 0,1 0,1 1,1 0,2 -1,0 0,2 -1,1 -1,0 0,1 -1,0 -1,1 0,1 -1,0 0,1 1,1 0,1 -1,0 0,1 -1,0 -2,2 0,1 -2,0 0,1 -1,0 -1,1 0,2 0,1 0,1 -1,1 0,1 -1,2 -1,0 0,2 0,0 -3,0 -2,-1 -2,1 -1,0 -2,-6 1,-2 -2,1 0,-1 0,0 -1,-1 -1,1 -1,0 0,-1 1,-1 -1,-1 -1,-2 0,-1 -1,0 0,0 -1,-1 0,-1 -3,-2 -3,1 -2,-3 0,0 -1,-1 1,0 2,-1 -2,-2 0,-1 1,-2 0,-1 1,-1 0,-1 1,0 1,-2 2,-1 1,2 1,0 0,1 1,0 2,-2 -1,-1 2,-1 0,-1 -1,0 0,-1 -1,0 -1,-1 -1,0 0,-2 -3,-2 0,-1 -2,0 0,1 -1,0 -1,0 0,0 1,0 1,-1 0,-1 -2,0 0,-1 1,0 1,1 1,0 1,-1 0,-2 0,-1 -1,-1 -2,0 0,0 1,-1 -1,-1 3,-1 1,-1 2,-1 -1,-1 1,-5 -1,0 -1,1 -1,-1 1,-1 2,-1 -1,-2 0,-4 -2,0 -1,-2 0,-1 0,-1 1,-2 4,-2 1,-1 0,-1 0,0 2,-3 0,-3 0,-3 1,-1 1,0 0,-1 0,-3 0,0 1,0 1,-4 1,0 0,1 1,0 0,-1 -1,0 1,0 0,-2 1,0 1,-1 0,-3 1,-1 1,1 1,-1 1,0 0,-1 1,0 0,1 1,-1 0,0 0,-1 1,0 1,-1 2,0 0,-1 1,0 0,-1 1,0 0,-1 0,1 0,0 0,-1 1,-1 0,-2 0,-1 2,0 0,-1 2,-1 0,-2 0,-1 2,0 1,-1 1,0 1,-1 0,-2 1,-1 0,-1 -1,-1 -1,0 0,-1 -1,0 -1,0 0,-1 -1,0 -1,-3 -2,0 0,-1 -1,0 -1,1 -1,0 -1,1 0,0 0,-1 -1,0 0,-1 1,0 0,-1 1,0 1,-1 0,-1 -1,0 0,-1 -1,-1 0,-1 1,0 1,2 0,0 1,1 1,0 1,-1 1,0 1,0 1,1 2,0 1,-1 0,0 1,1 1,0 2,0 3,0 1,1 1,0 0,-1 1,0 1,-1 0,-1 2,0 1,-1 0,0 3,2 3,0 2,-1 1,-2 1,-1 0,-1 z"},{"code":"DN","name":"Dadra and Nagar Haveli","d":"m 105,407 -1,2 -1,-1 -2,0 0,1 -1,-1 0,-1 -1,0 0,0 0,-1 0,-1 0,0 -1,-1 0,0 1,0 0,0 1,0 0,-1 1,1 0,-1 1,0 0,-1 0,1 1,0 0,1 0,0 -1,1 -1,0 0,2 0,0 1,0 1,0 0,-1 1,0 0,0 -1,1 z"},{"code":"DD","name":"Daman and Diu","d":"m 52,393 0,-2 1,-3 1,1 2,0 1,1 0,1 -2,1 2,1 0,1 -1,0 0,1 0,0 1,1 0,0 0,0 0,0 -1,0 -3,-2 z"},{"code":"DL","name":"Delhi","d":"m 188,205 1,1 0,1 1,0 1,2 1,0 0,2 1,1 -1,1 1,1 0,0 -2,1 0,0 0,1 -2,0 -1,-1 0,-1 -1,-1 0,0 -1,-1 0,1 -1,0 -2,0 -1,-1 0,-1 0,0 0,-1 1,0 0,0 1,-1 0,-3 2,0 1,-1 1,0 0,1 z"},{"code":"GA","name":"Goa","d":"m 115,504 3,0 1,-1 0,1 1,0 1,2 1,1 1,0 2,-1 0,0 1,0 0,-1 0,1 0,0 0,0 0,1 0,1 1,1 -1,1 1,1 0,1 1,0 0,2 -2,1 1,1 0,1 -1,1 0,1 1,1 -1,1 0,1 -1,1 -1,-1 0,1 -1,0 -1,1 0,0 -1,0 0,-1 -2,-2 -1,0 1,-1 -1,-4 0,-1 -1,0 -1,-1 2,0 0,0 -1,-1 -1,0 0,-1 -1,0 -1,-3 -1,-2 z"},{"code":"GJ","name":"Gujarat","d":"m 30,354 1,1 0,0 -1,-1 1,-1 z m -10,0 0,0 -1,1 0,-1 1,0 z m 18,-3 0,1 -1,0 0,-1 1,0 z m -30,-16 1,0 0,1 -1,0 0,0 -1,-1 1,0 0,-1 z m 1,-1 1,0 0,1 -1,-1 0,0 0,0 z m -2,-2 0,1 0,1 -1,0 0,-1 -1,1 0,0 1,-1 z m 0,-3 0,1 -1,1 0,-1 1,-1 z m -1,-1 0,1 -1,0 0,-1 0,0 z m -2,-4 1,0 1,0 -1,3 -2,2 -1,0 0,0 0,0 -1,0 0,0 -1,0 0,0 L 0,328 0,328 l 0,-1 1,0 1,-2 1,-2 z m -1,0 0,1 -1,1 0,-2 1,0 z m 4,-1 0,2 -2,0 0,-1 0,-1 1,-1 z m -2,-1 1,0 0,1 -1,0 0,-1 1,-1 z m 1,-2 0,1 -1,0 -1,1 0,-1 2,-1 z m 2,0 0,0 1,0 -1,1 -1,0 0,0 1,-1 0,0 z m -1,-1 1,2 -2,2 1,-2 0,0 -1,0 0,-1 1,0 z m -1,0 0,1 -1,1 0,2 0,0 0,0 -1,1 0,2 -1,0 -1,-1 1,-1 0,-1 0,0 1,-2 1,0 1,-1 1,0 1,-1 z m 56,-16 4,2 1,-1 1,1 2,-1 3,0 1,1 3,-1 0,1 1,0 0,-2 1,0 1,1 2,-2 1,0 0,1 2,1 1,0 0,0 2,1 1,0 -1,1 -1,0 -1,0 1,1 1,0 0,0 1,1 1,0 0,0 0,1 1,1 1,0 0,-1 1,-1 1,1 2,0 0,1 1,1 3,0 1,1 1,-1 -1,0 1,-2 0,0 1,0 1,-1 0,2 0,1 2,1 1,-1 0,0 0,1 0,0 0,1 -1,0 -1,3 1,1 2,1 -1,1 1,1 1,0 1,-1 0,-1 1,0 0,1 1,1 0,1 0,1 -1,2 0,2 0,0 1,0 1,2 1,0 0,2 1,-1 2,1 0,2 0,1 -1,1 0,0 1,0 0,1 1,-1 0,1 1,0 1,3 1,0 0,-1 0,0 0,1 1,0 0,1 1,0 1,1 0,2 1,1 1,-1 1,0 1,2 0,1 1,1 0,0 1,2 -1,0 0,1 1,1 1,-1 1,1 -2,3 0,2 -2,0 -2,3 -2,-1 -1,1 0,0 1,0 0,1 1,0 0,1 0,-1 0,1 1,0 0,-1 0,1 1,0 1,1 -1,0 -1,1 0,0 0,1 -1,0 0,-1 -1,0 0,2 1,1 0,0 1,0 0,3 1,0 1,0 -2,2 1,1 0,1 0,0 -7,3 1,1 0,1 1,1 0,1 -2,0 1,1 1,2 4,-1 2,0 0,1 1,0 1,0 1,-1 0,1 0,1 -2,1 0,0 0,0 -2,0 0,0 -1,-1 0,1 -2,1 0,0 0,2 -1,1 -1,0 0,2 -2,0 0,1 -1,0 -1,0 0,-1 -1,0 2,1 2,0 0,1 1,1 1,0 0,1 2,0 0,1 1,2 0,2 -1,0 -1,0 0,1 -1,0 0,1 0,1 -2,1 -1,0 -1,0 -1,0 -1,-1 -1,-1 -1,0 0,-1 -1,0 0,1 -1,0 1,1 1,0 0,1 0,0 -1,3 -1,1 1,1 0,3 -1,0 0,0 0,0 -1,0 0,1 -2,1 0,0 0,0 1,-1 0,0 -1,0 0,1 -1,0 -1,0 0,0 0,-2 1,0 1,-1 0,0 0,-1 -1,0 0,-1 0,1 -1,0 0,1 -1,-1 0,1 -1,0 0,0 -1,0 0,0 1,1 0,0 -2,0 -1,1 0,1 -1,0 0,1 -1,0 0,0 0,-3 1,-2 1,-3 0,-2 -2,-7 0,-1 0,0 -1,-3 1,0 -1,0 0,-2 -1,0 0,2 -1,0 0,-3 -1,-2 1,-2 1,-2 -1,1 1,-2 1,0 0,0 -1,1 -1,-1 1,-1 2,-1 2,0 1,-1 -1,0 -1,-1 -4,1 -1,-1 1,-1 1,-2 -1,-1 0,-2 1,-4 1,-1 1,0 2,1 1,-2 1,1 1,0 0,-1 0,1 -1,0 0,-1 -2,1 -1,0 -1,-1 -2,1 0,-1 -1,2 0,-1 0,0 -1,-1 -1,0 0,-1 -1,-1 0,0 1,0 0,1 1,0 0,2 0,1 -1,-2 0,1 1,1 0,0 0,-1 0,1 0,0 -1,4 -1,-3 1,-1 0,0 0,-1 -1,1 0,1 0,2 1,1 0,4 1,3 -2,4 -2,2 0,1 -1,0 0,1 0,1 1,1 -2,1 0,0 0,-1 -1,1 -3,1 0,0 0,0 -2,0 -3,2 -1,0 0,1 -2,1 -1,0 0,0 -4,1 -1,1 0,0 -1,0 0,0 -2,0 -2,1 0,0 -1,-1 0,0 0,0 0,0 0,0 0,0 0,-1 1,0 0,-1 -2,-1 2,-1 0,-1 -1,-1 -2,0 -1,-1 -1,3 0,2 0,0 -1,0 -4,-2 -7,-6 -8,-10 1,-1 -1,-2 0,0 -1,0 1,1 0,0 1,0 0,1 -10,-9 -6,-7 0,-2 1,-2 2,-1 0,0 -1,1 1,1 3,-1 0,0 -1,2 2,1 2,-1 0,-1 2,0 1,0 1,-1 -1,-1 1,1 0,1 2,0 0,-1 1,0 0,-1 -1,0 1,-1 0,1 0,0 1,1 1,-1 1,0 1,-1 1,0 0,-1 2,-1 1,0 2,0 2,-3 0,-2 1,-1 1,-3 1,-1 1,-3 -1,0 -1,1 0,2 -1,0 -2,-1 0,1 -1,0 -1,0 0,1 -7,2 -1,1 -1,2 -1,-1 -1,0 -1,-1 -2,0 -2,-1 -3,0 -8,-5 -1,0 -4,-3 0,0 2,-1 -1,0 0,-2 -1,-1 -1,0 0,-1 -1,0 -1,-1 0,-4 0,-1 0,0 0,-1 2,-2 1,-1 1,-1 0,0 -2,0 -2,2 0,-2 1,0 1,-1 2,-1 -1,0 -1,-1 0,0 -1,0 0,-1 0,0 4,0 0,-8 1,0 0,2 1,0 1,-2 1,1 2,-1 2,1 2,-1 4,0 2,-1 3,2 6,0 1,-1 1,-2 10,-3 1,0 -1,1 0,1 0,1 2,1 3,0 2,-1 0,-1 2,-1 1,0 1,0 2,-1 0,-1 -2,0 0,-2 0,0 0,-2 2,-1 z"},{"code":"HR","name":"Haryana","d":"m 180,156 1,-1 0,1 1,1 1,-1 1,2 1,0 0,0 0,1 1,1 0,0 1,0 2,1 0,2 -1,1 0,1 1,0 0,1 1,0 1,1 1,0 1,1 1,-1 0,1 -1,1 1,0 0,-1 1,1 1,0 0,0 0,0 0,1 -1,1 -1,2 -1,0 -1,1 0,0 -3,1 0,1 -2,2 -1,3 -1,1 1,2 -1,3 1,1 -1,0 1,2 0,1 0,1 -1,0 0,1 1,0 -1,2 0,1 0,0 0,1 0,2 2,2 -1,1 1,1 -1,0 0,1 0,0 -1,1 0,-1 -1,0 -1,1 -2,0 0,3 -1,1 0,0 -1,0 0,1 0,0 0,1 1,1 2,0 1,0 0,-1 1,1 0,0 1,1 0,1 1,1 2,0 0,-1 0,0 2,-1 0,0 3,2 0,1 -1,0 1,1 0,1 -1,0 2,1 -1,0 0,1 -1,0 0,1 1,0 -1,1 0,1 0,0 0,1 0,1 1,1 -1,1 1,0 0,1 -1,0 0,1 -1,0 0,1 -2,0 -1,1 0,0 0,0 -1,1 -1,-1 -1,1 0,-1 -1,0 0,1 -1,0 -2,-1 0,1 1,0 0,1 -2,0 0,2 -1,0 -1,0 0,-1 1,0 -1,-1 0,-2 0,0 0,-2 0,0 0,-2 1,-3 -2,-2 -1,0 0,1 -3,1 0,2 -1,0 -1,1 0,-2 -2,0 1,0 -1,-1 0,0 1,0 -1,-1 -2,0 -1,-1 -1,0 2,1 -1,1 1,1 0,1 -1,0 0,-1 -1,0 -2,0 1,1 -1,1 1,1 0,1 1,0 0,1 1,1 -1,1 -2,-1 -1,0 -2,0 0,-1 -1,0 0,0 0,0 1,0 0,-1 -1,0 1,0 0,0 1,0 0,0 1,0 0,0 -1,1 0,-1 -1,0 2,-2 1,0 0,1 1,0 -1,-1 0,-1 -1,0 0,-1 -1,-1 -1,-1 -1,-1 -2,0 0,-1 -3,-2 0,-1 -1,0 -1,-3 -1,-1 0,-1 -1,-2 1,-1 0,-1 -2,0 0,-1 -1,0 0,-1 -1,0 1,-1 0,-2 -1,0 0,1 -1,0 0,-1 -2,1 -1,-1 -2,1 -1,0 -1,-1 -1,0 -1,0 -1,-2 -2,-1 -2,1 -2,0 0,1 -1,0 0,-1 -1,-1 -1,0 0,-1 0,0 1,0 1,-2 -1,-1 1,-5 0,0 -1,1 -1,0 0,-1 2,-2 0,-1 -1,0 0,-1 0,0 3,1 0,0 1,-1 1,0 2,-1 1,1 1,0 0,1 1,0 2,2 2,-1 0,-1 0,1 0,1 1,1 0,0 1,1 0,-1 1,0 1,2 -1,1 0,1 -1,1 0,1 1,1 0,1 2,-1 0,0 -1,-1 1,-1 1,0 0,-1 1,0 1,-2 1,1 1,0 0,1 1,0 0,-1 2,0 0,-1 1,0 1,0 1,0 1,2 2,0 1,-1 0,0 1,-1 1,0 3,-2 -1,0 0,-1 1,0 0,-2 1,0 0,0 1,-2 -1,-1 0,0 0,-1 1,1 2,0 1,0 0,-1 1,1 0,-1 0,-1 1,0 1,2 1,0 0,0 1,-1 0,1 1,0 1,-1 0,-2 -1,0 0,0 -1,-1 -1,1 0,-1 1,0 1,-1 1,0 0,-1 -1,0 0,-1 1,-1 1,1 1,-1 1,1 0,1 1,-1 -1,-1 0,-1 1,-1 -1,-1 1,-1 -1,-1 0,-1 -1,1 0,-1 0,0 0,-2 0,0 0,-1 0,-1 -1,-1 z"},{"code":"HP","name":"Himachal Pradesh","d":"m 161,115 1,-2 -1,-1 0,-2 -1,-1 -2,-1 0,-1 1,0 2,1 3,-2 0,-1 3,-1 1,-2 2,-2 2,0 2,-1 1,0 1,1 2,0 1,-2 0,0 1,0 1,0 -1,2 1,1 1,0 1,2 2,1 1,0 1,1 1,0 0,2 1,0 1,1 0,1 0,0 1,1 0,1 1,0 1,-2 1,1 1,-1 1,0 1,-1 1,0 0,-1 1,0 2,2 -1,1 2,1 1,1 1,0 0,2 2,3 1,0 0,-1 1,0 1,-1 1,0 1,-1 1,0 2,-1 0,-1 2,-1 0,2 1,1 -2,1 0,1 0,1 1,1 2,-1 1,0 0,0 1,0 0,1 2,1 -1,2 0,2 -1,1 2,0 1,1 0,1 0,1 1,0 2,2 1,0 -2,5 1,1 0,1 0,1 1,0 1,2 -3,2 0,1 1,0 1,1 0,1 1,0 0,1 2,2 0,0 0,1 1,1 0,2 -3,0 -1,-1 0,-1 -3,0 0,-1 -1,0 -1,1 -1,0 -1,-1 -1,0 0,0 -1,-1 -1,0 0,1 -1,0 -1,1 -2,0 -1,1 -1,0 0,1 -1,-1 -1,1 -1,2 -1,0 1,1 -1,1 0,0 -1,-1 -1,0 0,1 1,0 0,2 -1,-1 0,1 -1,1 1,1 0,1 1,1 0,1 -1,1 1,1 1,0 0,1 0,1 -3,1 -2,1 0,1 0,0 0,0 0,0 -1,0 -1,-1 0,1 -1,0 1,-1 0,-1 -1,1 -1,-1 -1,0 -1,-1 -1,0 0,-1 -1,0 0,-1 1,-1 0,-2 -2,-1 -1,0 0,0 -1,-1 0,-1 0,0 -1,0 -1,-2 -1,1 -1,-1 0,-1 -1,1 0,0 -1,-1 -2,-1 0,-1 1,-1 -1,0 0,-1 1,-1 0,0 -1,0 0,-1 -1,-1 -1,1 0,-1 0,1 0,-1 -1,0 0,-1 -1,1 0,-1 -1,-2 0,-1 0,1 -1,0 0,1 -1,0 0,1 -3,0 0,-1 -1,0 0,-1 -3,-6 -2,-4 1,0 -2,-3 -2,-1 -2,-2 -1,0 -1,0 0,0 2,-2 -1,-1 0,-1 2,-1 2,-3 2,-1 -2,-2 z"},{"code":"JK","name":"Jammu and Kashmir","d":"m 140,1 1,1 2,0 2,0 1,-1 2,-1 2,1 2,3 2,3 3,3 1,2 3,2 3,2 3,3 3,1 3,3 2,1 3,0 2,3 0,2 0,2 1,2 1,2 3,1 3,0 4,1 2,2 1,3 1,2 3,0 4,-2 3,-1 3,0 2,-3 2,-2 3,-1 2,-1 2,-2 3,0 3,1 2,1 1,-1 0,-3 1,-1 2,-1 2,2 1,2 2,0 3,1 2,1 2,-1 1,-1 1,2 1,2 2,1 2,2 1,2 0,2 0,2 0,1 -1,2 0,1 -1,1 0,2 0,3 -1,2 -1,2 -1,1 0,2 -1,1 -2,1 -2,1 0,2 -1,1 -2,0 -2,0 -1,1 0,1 1,2 1,2 -1,4 -2,2 -1,1 -2,-1 -2,-1 -1,1 -2,0 -1,0 0,1 0,2 1,2 1,1 1,2 0,1 -1,1 -1,1 0,1 0,2 0,1 3,3 0,2 2,1 5,0 0,1 -1,3 0,1 2,2 0,2 1,1 1,2 0,2 -2,1 -3,2 -1,-1 -1,0 -2,1 0,2 -1,0 -2,1 -1,-1 -3,-3 0,-2 0,-1 -1,-2 -2,1 -1,1 -2,0 -1,1 -1,0 -1,1 0,1 -1,0 -2,1 -1,-1 0,-1 0,-1 2,-1 -1,-1 0,-2 -2,1 0,1 -2,1 -1,0 -1,1 -1,0 -1,1 -1,0 0,1 -1,0 -2,-3 0,-2 -1,0 -1,-1 -2,-1 1,-1 -2,-2 -1,0 0,1 -1,0 -1,1 -1,0 -1,1 -1,-1 -1,2 -1,0 0,-1 -1,-1 0,0 0,-1 -1,-1 -1,0 0,-2 -1,0 -1,-1 -1,0 -2,-1 -1,-2 -1,0 -1,-1 1,-2 -1,0 -1,0 0,0 -1,2 -2,0 -1,-1 -1,0 -2,1 -2,0 -2,2 -1,2 -3,1 0,1 -3,2 -2,-1 -1,0 0,1 2,1 1,1 0,2 1,1 -1,2 -1,2 -1,0 -1,1 -4,2 -1,2 0,-1 0,0 0,-1 -1,0 -2,0 -3,-2 0,0 -1,0 -1,-2 -1,0 -1,1 -3,-1 -3,0 -1,-3 1,-1 -1,-2 1,-3 -1,0 -1,2 -2,0 -1,1 -3,0 -1,-1 -2,-1 -2,-2 -2,-1 -2,-2 -3,0 -1,-2 -1,-1 -1,-1 1,-3 -1,-2 0,-3 1,-1 -1,-3 0,-1 0,-2 -1,-2 0,-1 1,-1 -1,-3 -1,-2 0,-3 0,-2 -1,-3 0,-3 0,-2 1,-1 2,-1 2,-1 0,-2 1,-2 1,0 3,0 1,-1 1,-3 1,-2 0,-2 -2,-2 -2,-1 -2,-1 -1,-1 -1,-2 0,-2 1,-1 1,-1 -1,-2 -2,0 -2,0 -2,-1 -3,0 -2,-2 -1,-2 -1,-3 -3,-1 -3,-1 -2,1 -2,0 -1,-1 0,-2 0,-1 0,-2 0,-2 1,-2 2,-2 2,-2 2,-3 2,-3 1,-3 2,-1 3,0 4,0 4,0 2,-1 -2,-2 -2,-1 1,-1 2,0 2,2 3,1 1,-2 2,0 2,-1 1,-1 2,-1 1,-1 L 136,0 l 2,0 z"},{"code":"JH","name":"Jharkhand","d":"m 321,307 5,1 3,-1 1,0 1,-2 1,1 1,3 1,-1 0,-1 1,1 0,-1 0,0 1,0 0,0 0,1 0,0 0,0 0,0 1,1 -1,1 0,1 1,0 0,0 0,1 1,0 1,1 0,1 1,0 1,1 1,-1 0,-1 1,0 0,-1 2,0 0,-1 2,-2 1,0 0,1 1,0 0,2 1,0 0,-1 1,0 0,-1 0,1 1,0 2,-1 0,-1 3,-1 0,-1 4,-1 1,1 0,-1 1,10e-4 0,-1 2,0 0,-2 1,-1 1,-3 1,1 2,0 2,2 2,-1 0,1 1,0 1,1 0,2 1,0 0,-1 1,1 1,0 0,1 0,1 -1,1 1,0 1,1 1,0 0,-1 0,0 0,-2 1,0 1,-2 1,1 1,0 0,-1 1,0 1,1 0,1 1,0 0,0 0,0 1,1 0,-1 1,-1 3,1 1,-4 0,0 1,-1 1,0 0,-1 0,-3 1,-2 1,0 1,0 1,-3 1,0 0,-1 2,1 0,-1 0,-1 0,-1 1,0 0,-1 1,0 1,1 2,0 0,1 2,0 0,1 0,0 0,3 2,1 2,2 0,1 -2,1 0,1 -1,0 0,1 0,1 0,0 0,-1 0,1 0,1 1,0 0,1 1,0 -1,1 0,0 -1,0 1,0 0,1 -1,0 -2,-1 1,1 0,1 0,0 0,0 -1,2 1,0 -1,2 -1,0 -1,1 -1,0 0,1 1,1 0,1 -3,0 1,1 -1,1 0,0 -2,-1 0,1 0,0 -1,1 -1,0 1,1 -2,-1 -1,0 0,0 0,-1 -2,0 0,2 1,0 0,1 -1,1 0,-1 0,2 -1,0 -1,0 0,0 -1,0 1,1 0,1 -1,0 -3,-2 -1,0 -1,-1 0,0 0,0 -1,1 -1,0 1,2 -1,2 -1,0 0,0 -1,0 -2,1 -1,1 -2,0 0,0 -1,1 0,1 0,1 0,0 -2,1 0,0 0,0 0,0 -1,0 0,0 0,-1 0,0 -2,0 0,-2 -2,0 -1,1 1,1 -2,1 -2,0 0,1 1,1 -1,0 0,1 -1,1 0,2 1,0 1,1 3,0 0,1 2,1 0,1 1,1 2,0 2,1 0,0 2,0 0,1 1,0 0,1 -1,0 0,0 -1,1 1,1 -1,1 0,2 2,2 1,0 2,1 1,2 2,0 1,2 0,1 -1,0 0,1 2,1 0,2 1,1 0,1 -1,0 0,0 0,1 0,1 -1,0 0,0 -1,0 0,0 -1,0 0,-1 -1,0 0,-1 -1,0 -1,-1 -1,0 0,0 -2,-1 -2,-2 -4,-1 -1,-2 0,1 -1,0 0,1 1,1 0,1 -1,1 1,0 0,0 1,0 -2,1 1,1 -1,2 -1,2 -1,0 0,1 -3,-1 1,-2 1,0 -1,-1 -3,1 -1,-1 -1,0 -1,0 -3,-2 -1,0 0,1 -1,0 0,0 -1,2 0,-1 -1,-1 0,0 0,-1 -1,0 0,-1 -1,0 -1,1 0,0 1,-1 1,-4 1,0 0,-1 -1,0 0,-1 0,0 0,-3 -2,1 0,0 -1,1 0,-1 -1,0 -1,0 -1,0 0,1 -5,0 -1,0 0,1 -1,0 0,1 -3,0 -1,-1 -1,0 -1,-1 0,-2 -3,-1 0,0 0,-1 2,-2 1,0 1,-1 0,-2 1,-1 1,0 1,-2 1,0 0,-2 0,-1 -2,0 0,-1 -1,0 -1,-1 -1,1 0,-3 -2,-1 1,-4 -1,-1 -1,0 -1,-1 0,-2 1,-2 0,-2 -1,0 0,1 -3,-1 -1,-2 0,-2 -1,-2 -3,-1 0,0 -1,0 -1,-3 -1,0 0,-1 -2,0 0,0 2,-4 -1,-1 2,-1 0,-1 -1,0 0,-1 0,-1 z"},{"code":"KA","name":"Karnataka","d":"m 124,505 -1,0 1,0 0,-1 2,-1 0,-1 0,1 1,0 2,-1 1,-2 -1,0 1,-1 0,1 0,0 0,-1 2,-3 -1,0 -1,0 0,0 1,-1 1,1 0,-1 1,-1 0,-1 -2,-1 0,-1 -1,0 0,1 0,-1 -1,-1 0,-1 0,0 0,1 0,-1 -1,0 0,-1 -1,0 0,-1 -1,1 0,0 1,0 0,-1 1,1 0,-1 1,0 0,0 1,0 0,-1 1,-1 0,-1 0,1 1,0 0,2 1,-1 0,-1 1,0 -1,-1 1,-1 0,-1 3,-1 1,0 0,-2 1,0 0,-1 -1,0 0,0 2,0 0,0 1,-1 1,2 1,0 0,1 1,0 1,-1 0,-2 1,0 1,-1 1,0 1,0 1,1 2,0 0,-1 1,0 0,1 1,0 1,0 0,-2 -1,0 1,-1 0,-1 -1,-2 1,-1 0,-1 -1,-1 0,-1 -1,0 0,-1 1,0 0,-2 1,0 0,1 1,0 1,1 0,-1 1,1 1,-1 0,1 1,1 3,-1 1,1 1,-1 1,1 0,1 0,-1 2,-1 1,1 1,0 0,1 1,0 1,-1 -1,0 0,-1 -1,0 0,-1 1,-1 -1,0 0,-1 -1,0 0,-1 2,0 0,-1 1,0 0,-1 1,0 0,-1 1,0 0,1 1,-1 1,2 1,0 0,-1 1,0 0,-1 1,0 1,-1 -1,-1 0,-1 1,1 2,-1 0,-3 1,0 0,-1 0,-1 -1,0 1,-2 1,0 1,1 0,0 1,1 1,0 0,-1 1,0 0,-1 1,0 0,-1 1,-1 0,-1 2,-1 1,1 1,0 0,1 1,0 -1,2 2,0 1,1 1,0 0,-1 1,0 0,0 1,0 -1,2 1,1 0,1 -1,1 1,1 1,0 0,1 0,1 0,0 0,1 -1,0 0,1 -1,0 0,1 0,0 0,1 0,0 1,0 0,0 -2,1 0,2 1,0 0,1 1,-1 0,1 1,0 0,1 2,1 0,1 -1,0 0,0 0,1 -1,0 0,1 -1,0 0,1 -1,0 1,1 0,1 -1,0 -1,0 0,2 0,0 -2,1 0,0 -1,1 2,1 1,2 -1,2 0,3 -1,0 0,2 1,0 0,1 -1,0 0,1 1,0 0,1 -2,0 1,1 -1,0 0,1 -1,0 0,0 -1,0 1,1 1,1 1,0 2,0 2,1 0,1 -1,0 -1,1 -1,0 0,0 0,1 0,0 -1,1 0,1 0,0 0,2 0,1 0,2 0,0 -5,-1 -2,0 -2,1 -1,1 1,0 0,2 2,2 0,1 -1,-1 -1,0 0,3 -1,0 0,0 1,1 1,2 1,0 0,1 1,0 0,1 -1,1 1,1 0,1 -1,0 0,0 -2,3 -1,0 0,-1 -1,0 0,0 -2,0 -2,-1 0,0 0,1 0,1 1,0 1,0 0,3 -1,1 0,1 -1,3 1,2 1,0 1,1 2,0 -1,1 0,1 -1,0 -1,1 0,1 1,1 -1,0 0,1 2,0 1,1 1,0 0,-2 1,-1 2,1 1,0 0,1 2,0 0,1 1,1 1,0 -1,-2 0,-1 1,0 0,1 1,0 0,3 -2,0 0,1 -1,0 0,1 1,0 0,0 -1,2 1,0 0,1 1,0 0,1 0,1 -1,1 0,0 -1,0 0,-2 -1,-1 -3,1 -1,-1 -2,0 0,-1 0,-2 -2,0 0,1 -1,0 0,1 1,0 1,1 -1,1 2,2 0,1 -1,0 -1,2 1,2 0,0 0,-1 1,1 1,0 1,0 0,-1 -1,-1 1,0 0,-1 0,0 0,1 1,0 0,0 0,-1 0,1 1,0 0,1 1,0 1,0 0,1 1,0 0,3 1,0 0,-1 1,0 0,-1 1,1 1,-1 1,0 0,0 -1,0 1,0 0,0 0,1 1,0 0,1 0,-1 1,0 0,0 1,-1 0,-1 0,-1 1,0 1,1 1,-1 0,1 -1,0 0,1 0,0 0,-1 1,0 0,-1 2,1 0,1 -1,1 1,1 0,1 -1,0 0,0 0,1 2,0 0,1 1,0 0,1 1,-1 3,0 -1,5 1,0 -1,0 1,0 1,0 0,0 1,0 1,1 1,-1 0,1 0,1 -1,0 1,1 -1,1 0,0 -1,0 0,1 -1,0 0,1 -1,0 0,1 -1,0 -1,-1 -1,2 -1,0 0,2 0,0 -2,0 -2,-2 -1,0 0,1 0,0 -1,-1 0,1 0,0 1,-1 0,0 -3,1 0,1 -1,3 -1,0 -1,1 -1,-1 -1,0 0,1 -1,1 0,1 1,0 -1,1 1,0 0,1 0,1 -1,2 -2,0 0,1 5,1 1,1 -2,2 -1,2 -4,0 0,1 -1,0 0,1 -1,2 -1,-1 -1,0 -1,-1 -1,0 0,0 -3,0 0,1 -1,0 0,-1 -1,0 0,0 -1,0 -1,0 0,1 -1,0 -1,3 0,1 0,1 0,0 -1,0 -4,0 0,-1 -1,-1 -1,1 -1,0 0,0 -1,-1 0,0 0,-1 -2,0 -1,-2 -1,0 -1,-1 -2,0 0,-3 -2,1 -2,0 -1,-1 -1,-2 -2,0 0,-1 -1,0 -1,-1 -1,0 -2,-3 -1,0 0,-2 -1,-1 0,-1 1,0 0,-1 -2,1 0,-1 -1,-1 0,-1 1,0 -1,-1 -1,1 0,-1 -1,0 0,0 0,-1 -1,0 0,1 -1,0 0,-1 -1,0 0,0 -1,0 0,-1 0,-1 -3,1 0,0 -1,-2 -3,-11 -1,-6 -1,-5 -1,-2 -1,0 -1,-1 -1,-3 -1,-1 -2,-6 1,-1 -1,0 0,1 -1,0 0,-2 -1,-1 0,0 0,-2 -1,-1 -1,1 -2,-2 1,0 0,-1 0,0 0,-1 0,0 1,-1 1,0 0,-1 1,1 1,-1 0,-1 1,-1 -1,-1 0,-1 1,-1 0,-1 -1,-1 2,-1 0,-2 -1,0 0,-1 -1,-1 1,-1 -1,-1 0,-1 0,-1 0,0 0,0 0,-1 0,1 -1,0 z"},{"code":"KL","name":"Kerala","d":"m 140,568 3,-1 0,1 0,1 1,0 0,0 1,0 0,1 1,0 0,-1 1,0 0,1 0,0 1,0 0,1 1,-1 1,1 -1,0 0,1 1,1 0,1 2,-1 0,1 -1,0 0,1 1,1 0,2 1,0 2,3 1,0 1,1 1,0 0,1 2,0 1,2 1,1 2,0 2,-1 0,3 2,0 1,1 1,0 1,2 2,0 0,1 0,0 1,1 0,0 0,1 -1,0 -1,1 -1,0 -1,-1 -1,1 0,2 1,0 1,1 0,0 2,1 1,1 1,1 1,0 0,1 -2,1 0,1 1,0 3,0 2,-1 1,0 -1,1 1,0 0,2 1,0 -2,0 -1,2 4,1 0,1 1,0 0,1 -1,2 0,1 -1,0 1,1 0,4 1,1 0,1 0,0 1,0 0,0 1,1 1,0 1,-1 0,-1 2,-1 1,0 0,1 1,1 0,1 1,0 0,2 -2,1 1,2 0,1 -1,0 -1,2 1,0 0,1 1,1 -1,0 0,1 0,0 -1,2 1,0 1,1 1,-1 0,1 0,-1 0,1 1,1 0,1 -1,0 0,2 -1,0 0,1 0,2 -1,1 0,1 -1,1 0,1 -1,1 1,1 0,1 1,0 1,1 -1,2 -1,1 0,0 2,4 0,1 -1,0 0,1 -2,1 1,1 -1,0 -1,1 0,0 -3,-2 -7,-10 -2,-1 -1,-2 -4,-8 -2,-12 0,0 1,2 1,1 0,3 1,0 -1,3 1,0 0,0 2,0 -2,-1 0,-1 0,-1 0,0 0,-1 -1,0 0,-3 -1,-1 0,0 0,1 0,0 -1,-3 0,-1 -1,-1 1,4 0,0 -3,-9 -4,-9 -1,-5 -3,-7 -1,-2 -1,-1 -2,-4 -3,-3 -1,0 -2,-3 -1,0 -1,0 0,-2 -4,-9 -2,-5 z"},{"code":"LD","name":"Lakshadweep","d":"m 102,663 0,0 0,0 0,0 0,0 0,0 0,0 0,0 0,0 0,-1 z m 12,-38 0,1 0,0 0,0 0,0 0,0 0,-1 z m -28,-1 0,0 0,0 0,0 z m 28,0 0,0 0,0 0,-1 z m -21,-9 0,0 0,0 -1,0 1,-1 z m 22,-5 0,0 1,0 -1,0 0,0 0,0 0,0 z m -32,0 0,-1 0,0 0,0 0,0 -1,1 z m 2,-3 0,0 0,0 0,0 0,0 0,0 z m 1,0 0,0 0,0 0,0 z m 8,-4 0,0 0,0 0,0 0,0 0,0 z m -13,-2 0,0 0,0 0,0 z m 14,-1 0,1 0,1 0,-1 0,0 z m 4,-5 0,0 0,0 0,0 0,-1 0,0 0,0 z m -17,-2 0,0 0,0 0,0 z m 11,-2 0,0 0,0 0,-1 z"},{"code":"MP","name":"Madhya Pradesh","d":"m 210,253 1,0 0,-1 1,0 1,1 1,0 1,1 2,1 2,0 1,-1 0,0 0,0 1,1 1,0 1,1 1,0 1,0 0,1 1,-1 0,2 -1,1 0,0 0,1 0,0 1,1 0,1 2,0 0,1 -1,0 0,1 1,0 0,0 0,0 -1,0 0,1 0,0 -1,0 0,1 -1,0 0,1 -1,0 0,1 -1,0 1,1 -1,1 0,2 -1,1 0,1 -1,0 0,1 -1,-1 0,0 0,0 0,0 -2,1 1,2 0,1 -3,1 -1,1 -1,-1 -1,1 -2,0 -1,1 -1,0 0,1 0,1 -1,1 -1,0 0,1 -1,1 1,1 0,1 1,0 0,1 1,1 0,1 1,1 -1,0 1,1 -1,0 -1,1 0,2 -3,3 0,1 1,1 0,2 1,2 0,3 -1,1 1,1 0,1 2,1 -1,1 1,1 1,-1 1,-2 2,1 2,3 1,0 1,0 0,0 0,0 1,2 0,-1 1,0 1,-2 1,-1 0,-2 -2,-1 0,-1 0,0 1,0 -2,-3 -2,1 -1,0 0,-1 1,-1 0,-2 0,0 0,-1 -2,-1 0,-1 -1,0 0,-2 -1,-1 -1,-4 -2,-1 -1,1 -1,0 0,0 1,0 1,-1 0,0 1,0 0,0 0,-1 1,0 0,-1 1,0 0,-1 1,0 1,-1 1,0 0,0 -1,1 0,0 0,1 1,0 0,1 1,0 0,-1 1,0 -1,0 -1,-1 0,-1 1,1 2,0 0,0 -1,0 0,0 0,-1 -1,-1 1,0 0,-1 1,0 0,0 0,0 0,1 -1,0 0,1 -1,1 1,0 1,0 0,1 -1,1 -1,-1 1,0 0,-1 -2,0 -1,1 0,0 -1,0 0,0 1,0 0,1 1,1 1,-3 1,0 1,0 0,2 -1,1 -1,0 0,1 0,0 0,2 2,-1 1,1 0,-1 0,0 1,-1 0,1 1,1 -1,1 0,1 0,0 1,-1 1,1 0,0 0,1 1,0 0,-1 0,0 0,1 1,0 0,-1 -1,0 0,0 0,0 0,1 1,0 0,0 -1,-1 0,-1 1,1 0,0 0,0 0,-1 -1,0 0,-1 -1,0 0,-1 1,-1 1,0 0,1 0,1 0,-1 1,1 1,-1 1,0 -1,0 -1,1 0,0 -1,0 -1,1 0,1 0,-1 0,1 1,-1 0,1 1,0 2,-2 1,1 0,0 0,1 3,0 2,1 0,-1 1,0 -1,-2 1,0 0,1 1,-1 1,0 1,-2 1,0 1,0 1,-1 0,-1 1,0 0,-1 1,1 0,2 2,1 0,0 1,2 -2,1 -2,3 1,1 1,-1 0,0 0,-1 2,-1 1,1 1,0 0,-1 0,0 1,0 1,1 0,-1 1,0 0,-2 1,1 -1,0 1,1 0,0 0,1 1,0 1,0 0,-1 -1,0 0,-1 -1,0 2,0 1,1 0,-2 1,0 1,1 -1,1 0,1 -1,1 0,1 -1,1 0,1 1,0 1,0 0,0 0,0 0,0 0,0 1,0 0,1 1,0 0,-1 1,0 1,1 1,-2 1,1 0,0 1,0 0,-1 1,-2 0,-1 0,-1 1,0 0,1 0,-1 0,0 1,1 1,0 0,1 -1,0 2,1 1,-1 -1,-1 0,0 1,0 0,-1 1,0 0,1 1,0 -1,1 0,1 0,-1 0,0 -1,1 0,0 1,0 0,1 1,0 1,1 1,0 1,1 0,0 0,2 0,1 1,1 1,0 2,1 1,0 1,-1 0,0 1,1 0,0 0,1 1,0 0,-1 0,0 0,0 0,0 0,0 0,2 0,0 0,0 1,0 0,1 1,0 2,1 0,-2 1,-1 0,1 1,0 0,1 3,-1 1,1 0,1 1,0 0,1 1,10e-4 0,1 -1,0 -1,0 0,1 0,0 -1,3 1,0 0,2 0,1 0,0 0,2 -1,0 0,1 1,1 1,0 -1,1 1,0 0,1 0,0 -1,1 -2,0 0,1 -1,1 -1,0 0,1 -1,0 -1,-1 -3,0 -2,0 -1,0 -1,-1 0,0 -1,1 -2,0 -1,-1 -1,0 -1,0 -1,1 -1,0 -1,-1 0,0 -1,-2 -1,0 0,1 1,1 0,1 1,0 0,1 -1,1 -1,0 0,1 -1,0 0,1 1,0 0,1 0,0 1,-1 1,0 1,-1 1,0 0,1 2,0 1,3 1,0 0,1 1,0 1,0 0,1 1,0 1,1 0,1 -1,1 0,2 -1,1 -1,0 -1,1 -2,0 0,1 0,2 -2,1 0,1 -2,0 0,1 0,2 -1,1 0,1 0,0 0,-1 0,1 -1,0 0,1 -1,0 0,1 -2,0 -1,1 -1,0 0,1 0,0 -1,1 0,-1 -1,0 0,1 -1,0 -1,1 -1,-1 -1,1 0,3 -1,1 -1,0 0,2 -1,0 1,0 0,1 -1,0 0,-1 -1,0 -1,4 -1,0 0,0 0,3 0,1 -1,0 -1,1 0,3 0,3 -2,3 0,0 -1,0 -2,-2 -1,0 0,1 -1,0 0,-1 0,-1 -1,-2 -2,-2 -2,0 -2,1 -1,1 -1,0 -1,0 0,1 -1,0 -3,-2 -2,1 -2,0 -1,-3 -2,0 0,0 -1,0 -3,-1 0,2 -2,0 -1,1 -2,0 0,0 -2,1 0,1 0,0 1,1 0,1 -1,0 0,0 -2,0 0,0 -1,-1 -1,1 -3,-1 0,-1 -1,0 -2,1 0,-2 -1,0 0,1 -1,0 -1,0 -1,-1 0,1 -2,0 0,1 -5,3 -1,0 -2,-1 0,0 -1,0 0,0 -1,0 0,-1 0,1 0,0 -1,0 0,1 0,0 -2,0 0,-2 -1,0 0,-1 1,-1 2,1 1,0 -1,0 0,-1 -1,-2 -1,-2 -4,0 0,1 -1,0 0,1 -1,-1 0,0 -2,0 -4,3 -1,0 0,0 -1,0 0,1 -1,0 1,1 0,1 -3,3 1,1 -1,2 -3,0 -1,2 -2,1 -2,0 0,0 -2,0 -1,-2 1,0 0,0 -1,-1 0,0 -1,-3 -1,0 -2,-1 -2,0 -4,0 -1,0 -1,1 -2,0 -1,0 -1,0 -1,0 0,-1 -2,0 -2,-1 -1,-2 -3,-1 -2,0 -5,-2 0,-1 -1,0 0,-2 0,-2 -1,-1 -1,0 0,-1 -1,0 -1,1 -1,0 0,1 -2,0 -1,-1 0,0 0,-1 -1,-1 2,-2 -1,0 -1,0 0,-3 -1,0 0,0 -1,-1 0,-2 1,0 0,1 1,0 0,-1 0,0 1,-1 1,0 -1,-1 -1,0 0,-1 0,1 -1,0 0,-1 0,1 0,-1 -1,0 0,-1 -1,0 0,0 1,-1 2,1 2,-3 2,0 0,-2 2,-3 -1,-1 -1,1 -1,-1 0,-1 1,0 -1,-2 0,0 1,-1 3,1 1,-1 1,0 1,-1 1,0 1,0 0,0 -1,0 1,0 0,-1 -1,0 -2,-1 0,0 -1,-1 1,-1 0,-1 1,-1 1,0 1,-1 1,0 1,-1 0,0 1,0 1,-2 1,0 -1,-1 1,-1 -1,-3 0,-1 2,-2 -2,-4 1,0 0,-1 -1,0 -2,0 1,-1 0,-1 1,-2 -1,0 0,-1 -1,0 -1,-1 1,-1 0,-1 1,0 0,-1 1,-1 -1,0 1,-2 2,3 1,0 0,-1 1,0 0,-1 1,0 0,-1 -2,0 -1,-1 0,0 0,-1 -1,-2 0,-1 0,1 0,0 1,0 0,1 3,1 0,-1 1,0 0,-2 1,-1 0,-1 4,0 0,0 -1,0 0,1 0,1 -1,-2 0,0 1,1 -1,1 1,0 0,0 2,0 0,1 -2,1 -1,-1 -1,0 0,-1 -1,0 0,0 0,1 1,1 -1,1 0,1 1,1 1,0 4,1 3,-1 1,1 3,-2 2,1 0,1 0,0 0,1 0,0 1,0 1,1 0,0 0,0 -1,1 0,0 0,1 -1,1 -1,-1 -1,1 0,0 -1,0 0,1 1,1 1,0 0,1 -1,1 -1,2 1,0 0,1 1,0 0,1 -1,0 0,1 -1,1 -1,-1 -1,1 -1,0 0,-1 -1,-1 -1,2 0,1 2,1 0,0 0,0 1,1 1,0 1,1 0,-1 1,0 0,-1 -1,0 0,-1 1,0 1,1 0,0 1,0 0,0 2,-1 0,-2 2,-1 2,0 0,-2 1,-1 0,-1 1,-1 0,0 0,1 0,2 1,0 1,-1 2,1 0,0 1,0 0,0 1,2 1,0 0,0 1,-1 0,0 1,0 0,0 2,-1 0,1 -1,1 1,1 1,0 1,1 1,0 1,0 0,-1 1,0 -1,-1 -1,-2 0,-3 -1,-2 1,0 0,1 1,0 0,1 1,1 1,0 1,-1 0,0 0,-1 0,-2 -1,-2 -1,0 0,-1 -1,0 -1,0 -1,-2 1,0 2,0 0,-1 -1,0 0,-1 -1,0 -1,-2 3,-2 2,1 1,0 1,-1 2,0 1,1 2,-1 0,-2 1,0 0,-1 -1,-1 0,-1 -1,0 1,-2 -1,-1 0,0 -1,1 0,1 -3,-1 -1,1 -1,0 0,1 -1,-1 -1,0 -2,0 0,-1 -2,0 -2,-1 0,-1 -1,0 -1,-2 0,-3 -1,-1 0,-1 1,0 0,-1 1,-2 1,0 0,-1 2,0 1,0 0,0 1,0 1,-1 0,0 1,-1 2,-1 1,-1 1,0 1,-1 2,0 2,-1 1,-1 2,0 0,-1 2,0 3,-2 1,0 1,-1 1,0 0,-1 1,0 0,-1 1,0 1,-1 2,0 0,-1 1,0 0,-1 2,0 0,-1 z"},{"code":"MH","name":"Maharashtra","d":"m 125,366 1,1 2,0 0,-1 1,0 1,-1 1,0 0,1 1,0 1,1 0,2 0,2 1,0 0,1 5,2 2,0 3,1 1,2 2,1 2,0 0,1 1,0 1,0 1,0 2,0 1,-1 1,0 4,0 2,0 2,1 1,0 1,3 0,0 1,1 0,0 -1,0 1,2 2,0 0,0 2,0 2,-1 1,-2 3,0 1,-2 -1,-1 3,-3 0,-1 -1,-1 1,0 0,-1 1,0 0,0 1,0 4,-3 2,0 0,0 1,1 0,-1 1,0 0,-1 4,0 1,2 1,2 0,1 1,0 -1,0 -2,-1 -1,1 0,1 1,0 0,2 2,0 0,0 0,-1 1,0 0,0 1,-1 0,1 1,0 0,0 1,0 0,0 2,1 1,0 5,-3 0,-1 2,0 0,-1 1,1 1,0 1,0 0,-1 1,0 0,2 2,-1 1,0 0,1 3,1 1,-1 1,1 0,0 2,0 0,0 1,0 0,-1 -1,-1 0,0 0,-1 2,-1 0,0 2,0 1,-1 2,0 0,-2 3,1 1,0 0,0 2,0 1,3 2,0 2,-1 3,2 1,0 0,-1 1,0 1,0 1,-1 2,-1 2,0 2,2 1,2 0,1 0,1 1,0 0,-1 1,0 2,2 1,0 0,0 0,1 -1,1 -4,2 -1,2 0,1 0,1 1,2 2,0 0,4 1,2 -2,1 -1,1 1,1 1,-1 1,0 -1,5 1,1 -2,1 -1,1 -3,1 1,1 -1,1 0,0 2,0 1,1 0,1 0,2 -1,1 -1,0 -1,-1 -1,0 0,1 2,0 0,1 -1,1 -1,0 0,0 1,0 1,0 0,-1 2,0 0,1 3,2 0,2 1,0 1,1 1,0 0,1 1,0 0,1 -2,1 1,1 -2,2 -1,0 0,-1 -1,0 -1,-2 -2,1 -1,2 -1,0 0,1 -1,1 0,1 -1,2 0,1 2,2 -2,1 -1,0 1,1 0,0 -1,0 0,0 -1,0 -1,0 -2,-2 -2,0 -1,-1 1,-1 0,-4 0,-1 -1,0 0,-2 2,-1 0,-1 1,-2 0,-2 -1,-1 -2,-2 -1,-1 -1,0 -2,1 -1,2 -1,0 0,-1 -2,1 -2,-2 -1,0 0,-1 -1,0 0,2 -1,1 0,1 -1,0 -2,-1 -2,0 -1,0 -1,0 1,-1 0,-1 -1,0 -1,0 0,-2 -1,0 -1,0 -2,-1 -2,0 -1,1 0,-1 -2,0 0,-1 -1,0 0,-1 -1,1 1,0 1,1 0,2 -1,1 0,1 1,1 0,1 -1,0 1,2 -3,1 0,2 -1,2 -2,0 -1,0 0,-1 -2,-2 -2,1 0,0 1,0 -1,0 0,1 0,0 -1,1 0,1 -1,0 0,1 -1,0 0,1 0,1 1,0 0,1 1,0 0,1 1,0 1,2 -2,0 -1,3 -1,-1 -1,1 0,3 -2,1 0,-1 -1,0 0,2 -1,0 -1,0 1,0 -1,0 1,0 -1,2 1,1 0,1 0,0 -1,0 0,1 -1,0 -1,-1 -2,0 1,-2 -1,0 0,-1 -1,0 -1,-1 -2,1 0,1 -1,1 0,1 -1,0 0,1 -1,0 0,1 -1,0 -1,-1 0,0 -1,-1 -1,0 -1,2 1,0 0,1 0,1 -1,0 0,3 -2,1 -1,-1 0,1 1,1 -1,1 -1,0 0,1 -1,0 0,1 -1,0 -1,-2 -1,1 0,-1 -1,0 0,1 -1,0 0,1 -1,0 0,1 -2,0 0,1 1,0 0,1 1,0 -1,1 0,1 1,0 0,1 1,0 -1,1 -1,0 0,-1 -1,0 -1,-1 -2,1 0,1 0,-1 -1,-1 -1,1 -1,-1 -3,1 -1,-1 0,-1 -1,1 -1,-1 0,1 -1,-1 -1,0 0,-1 -1,0 0,2 -1,0 0,1 1,0 0,1 1,1 0,1 -1,1 1,2 0,1 -1,1 1,0 0,2 -1,0 -1,0 0,-1 -1,0 0,1 -2,0 -1,-1 -1,0 -1,0 -1,1 -1,0 0,2 -1,1 -1,0 0,-1 -1,0 -1,-2 -1,1 0,0 -2,0 0,0 1,0 0,1 -1,0 0,2 -1,0 -3,1 0,1 -1,1 1,1 -1,0 0,1 -1,1 0,-2 -1,0 0,-1 0,1 -1,1 0,1 -1,0 0,0 -1,0 0,1 -1,-1 0,1 -1,0 0,0 1,-1 0,1 1,0 0,1 1,0 0,1 0,-1 0,0 0,1 1,1 0,1 0,-1 1,0 0,1 2,1 0,1 -1,1 0,1 -1,-1 -1,1 0,0 1,0 1,0 -2,3 0,1 0,0 0,-1 -1,1 1,0 -1,2 -2,1 -1,0 0,-1 0,1 -2,1 0,1 -1,0 1,0 0,0 -2,1 -1,0 -1,-1 0,-2 -1,0 0,-1 -1,1 -3,0 0,0 -1,0 1,0 -2,-3 -2,-1 -1,-2 -1,0 0,0 -1,-3 -1,-4 0,0 1,-1 -1,0 0,-1 -1,-2 0,-1 1,0 -1,-1 0,-1 0,0 0,-4 -1,-2 0,-2 0,0 0,-1 -1,0 1,-1 -1,-1 -1,-3 -1,-1 1,0 0,0 0,-1 -1,-2 -1,0 1,-1 0,0 0,-1 -1,-1 1,-1 -1,-1 0,-1 0,0 -1,-2 0,-2 0,0 -1,-1 0,-1 -1,-2 0,0 -1,-1 0,-1 -1,-1 0,-1 1,0 0,1 2,0 0,1 1,1 0,-2 -1,-1 -1,0 -1,-1 -1,0 0,-1 -1,-2 1,-2 -2,-3 0,-2 1,0 1,-1 1,1 0,0 0,-1 -1,0 0,-1 1,0 0,-1 0,-1 0,0 1,-1 -1,0 0,-1 -1,0 0,1 -1,1 -1,0 0,2 -1,1 0,-1 -1,0 0,-2 0,0 0,0 0,0 0,-1 -1,-2 0,-3 0,-1 -1,-1 0,-2 1,-1 0,-1 0,0 -1,-1 0,-1 1,0 -1,-4 -1,-1 0,0 1,0 0,-2 1,-1 0,-2 1,-1 0,0 1,0 0,-1 1,0 0,-1 1,-1 2,0 0,0 0,1 0,1 0,0 1,0 0,1 1,1 0,-1 2,0 1,1 1,-2 0,0 2,-1 0,-1 1,0 0,0 0,0 1,0 0,-3 -1,-1 1,-1 1,-3 0,0 0,-1 -1,0 -1,-1 1,0 0,-1 1,0 0,1 1,0 1,1 1,1 1,0 1,0 1,0 2,-1 0,-1 0,-1 1,0 0,-1 1,0 1,0 0,-2 -1,-2 0,-1 -2,0 0,-1 -1,0 -1,-1 0,-1 -2,0 -1,-1 1,0 0,1 1,0 1,0 0,-1 2,0 0,-2 1,0 1,-1 0,-2 0,0 2,-1 0,-1 1,1 0,0 2,0 0,0 0,0 2,-1 0,-1 0,-1 -1,1 -1,0 -1,0 0,-1 -2,0 -4,1 -1,-2 -1,-1 2,0 0,-1 -1,-1 0,-1 -1,-1 7,-3 z"},{"code":"MN","name":"Manipur","d":"m 529,289 0,1 1,0 0,1 1,0 1,1 2,-4 1,0 2,-2 0,-1 -1,0 0,-1 3,-1 2,0 1,0 0,-1 1,1 0,1 1,0 0,-1 1,0 0,1 2,0 1,0 2,-1 0,-1 1,-1 1,0 1,-2 0,0 0,1 0,0 -1,1 0,2 2,1 1,0 0,0 0,1 -1,1 -1,4 3,2 0,3 -1,1 0,1 -2,2 -1,3 -1,0 0,2 -1,1 -1,2 -1,0 0,2 -1,0 0,0 -1,1 0,1 -1,3 0,3 -1,2 -1,0 0,2 -1,0 -1,-1 -3,-1 -1,0 -2,1 -1,-2 -3,0 0,1 -1,0 -1,1 -1,-1 -1,-2 -1,0 0,0 0,1 0,0 -1,0 -1,1 0,-1 0,-1 -1,0 0,1 -1,0 0,-1 -1,1 0,-1 -1,0 -2,-1 1,-2 0,-2 1,-1 0,0 0,-1 0,0 0,0 1,0 0,-2 1,-1 0,0 1,0 -1,0 1,-2 -1,-1 1,-1 0,-2 0,0 1,1 1,0 0,-1 1,0 1,-1 0,0 0,0 0,-2 0,-1 1,0 1,-1 1,-3 z"},{"code":"ML","name":"Meghalaya","d":"m 454,283 3,-1 -3,-3 1,0 0,-1 0,-1 1,-1 0,0 0,0 2,-2 1,0 3,-1 1,-1 1,0 1,1 1,-1 1,1 0,1 1,-1 1,1 0,1 0,0 1,-1 1,0 0,1 1,0 1,-1 1,0 1,0 1,1 0,-1 1,0 1,1 1,0 -1,2 1,-1 1,0 -1,1 0,0 3,-1 0,2 0,1 1,0 1,-1 1,-2 2,0 1,0 2,-1 0,0 0,1 -1,0 1,-1 -1,0 2,-3 1,0 0,1 -1,1 1,1 1,-1 0,-2 2,-1 1,0 0,1 1,1 1,-1 1,0 2,0 1,-1 1,0 1,0 -3,3 0,1 1,0 -1,1 -1,1 0,3 1,-1 2,0 1,-1 1,1 0,1 1,0 1,1 1,0 0,1 1,0 1,-1 0,1 -2,2 1,0 0,1 1,0 0,1 0,0 1,1 0,0 0,1 0,0 0,1 -1,1 1,1 -3,1 -1,1 -2,-1 0,1 -1,0 0,2 -1,0 0,0 -2,0 0,-1 -2,0 -3,-2 -6,1 -1,0 0,1 -1,0 -1,1 -1,-1 0,-1 -3,1 -1,-1 -2,0 -1,-1 -4,0 -5,1 -2,-1 -1,1 -1,0 -4,0 -1,1 -2,-1 -5,-1 -3,-2 -3,0 0,0 -1,-2 1,-2 0,0 1,0 z"},{"code":"MZ","name":"Mizoram","d":"m 505,313 3,0 0,2 1,0 0,0 1,0 0,-2 1,0 0,-2 1,-1 2,-4 1,3 1,-1 1,0 0,0 1,0 1,0 0,0 0,0 0,1 0,0 -1,1 0,2 -1,2 2,1 1,0 0,1 1,-1 0,1 1,0 0,-1 1,0 0,1 0,1 1,-1 1,0 0,0 0,2 1,1 0,4 1,2 -1,6 0,1 -1,1 1,3 0,2 0,0 -2,3 -1,0 -1,-1 -1,0 0,1 1,2 -1,0 0,2 0,0 0,2 0,1 1,3 -1,2 0,0 0,1 1,1 0,4 -1,0 0,1 0,0 -2,-1 -1,0 0,2 -1,0 0,3 0,0 -1,-1 -1,0 0,2 -1,-3 0,0 -3,-2 0,0 0,3 -2,1 0,-2 -1,-2 0,0 0,0 0,-1 -2,-9 0,-2 0,-2 -1,0 -1,-2 0,-2 0,0 0,-1 -1,0 0,-3 -1,-1 0,-3 1,0 -1,-2 0,-1 -1,-3 0,-3 0,0 0,-1 -1,-1 0,0 0,-2 1,0 0,-1 0,-1 1,0 0,-1 0,-1 0,-1 0,-1 0,-3 z"},{"code":"NL","name":"Nagaland","d":"m 565,248 1,4 -1,1 1,0 0,1 1,0 -1,1 0,1 0,0 -2,2 0,1 -2,3 1,1 0,1 1,0 0,3 0,1 -1,1 0,1 1,1 -2,3 -1,1 0,1 0,1 1,3 -2,2 0,1 -1,0 0,1 -1,0 -1,2 -3,1 0,0 -1,0 -2,-1 0,-2 1,-1 0,0 0,-1 0,0 -1,2 -1,0 -1,1 0,1 -2,1 -1,0 -2,0 0,-1 -1,0 0,1 -1,0 0,-1 -1,-1 0,1 -1,0 -2,0 -3,1 0,1 1,0 0,1 -2,2 -1,0 -2,4 -1,-1 -1,0 0,-1 -1,0 0,-1 0,0 0,-1 1,-1 0,-1 -1,-1 -1,-2 2,-2 2,-1 2,-2 3,-2 0,-1 1,-1 0,-1 1,1 0,1 0,1 1,-1 1,0 1,-1 1,-1 -1,-2 1,-2 0,-2 2,-4 1,0 0,-3 2,-2 0,0 0,2 0,0 1,-1 1,-1 0,-2 1,0 0,-1 2,-1 1,0 1,-1 1,0 1,0 2,-2 2,-3 1,0 1,1 1,0 2,-1 z"},{"code":"OR","name":"Odisha","d":"m 391,392 3,0 0,1 -1,0 0,0 -2,1 0,0 0,0 -1,0 0,1 -1,0 1,-3 1,0 z m -60,-39 3,1 0,2 1,1 1,0 1,1 3,0 0,-1 1,0 0,-1 1,0 5,0 0,-1 1,0 1,0 1,0 0,1 1,-1 0,0 2,-1 0,3 0,0 0,1 1,0 0,1 -1,0 -1,4 -1,1 0,0 1,-1 1,0 0,1 1,0 0,1 0,0 1,1 0,1 1,-2 0,0 1,0 0,-1 1,0 3,2 1,0 1,0 1,1 3,-1 1,1 -1,0 -1,2 3,1 0,-1 1,0 1,-2 1,-2 -1,-1 2,-1 -1,0 0,0 -1,0 1,-1 0,-1 -1,-1 0,-1 1,0 0,-1 1,2 4,1 2,2 2,1 0,0 1,0 1,1 1,0 0,1 1,0 0,1 2,0 0,0 0,2 2,0 1,1 3,0 1,1 0,1 -1,2 1,1 1,0 0,-1 1,-1 0,-1 1,0 1,3 2,1 0,1 2,0 0,1 1,0 0,1 0,1 0,0 -2,1 -4,0 -2,1 -3,2 -2,2 -1,3 0,1 3,7 0,1 -2,0 -1,1 -1,3 1,0 -1,-1 1,0 0,0 0,0 2,-1 0,0 1,0 1,0 -5,4 -1,3 1,0 0,1 -2,2 -3,1 -3,4 0,1 -1,0 -1,-2 -1,0 0,1 1,0 1,2 -15,5 -6,3 -5,4 -2,2 -3,2 -2,2 -1,2 -1,-1 0,0 -1,-1 0,-1 -1,0 0,1 -1,0 1,1 1,0 0,1 -1,0 -1,1 0,-1 -2,1 0,1 -1,-1 1,1 -1,1 0,1 -1,1 -1,0 0,0 -1,0 0,0 0,0 -1,0 0,2 -4,0 -1,1 -1,0 -1,-1 -2,0 -1,0 -2,-4 -1,1 1,2 -1,0 -1,-1 0,-1 -1,0 -2,-3 -1,1 0,1 -1,1 -1,-1 0,2 -1,0 0,0 0,0 0,-1 0,0 0,-1 0,0 0,1 0,0 -1,0 0,1 -1,-1 -1,0 -1,0 0,2 0,-1 1,1 -1,0 1,1 0,1 -1,0 0,1 -2,0 0,1 -1,0 0,1 0,-1 -1,-1 -2,3 -1,0 0,1 1,0 -1,0 0,0 1,0 -2,2 0,1 0,0 0,1 -1,0 -2,1 -1,0 0,-1 -1,0 -1,-1 0,0 0,1 -1,1 -2,1 -1,1 -1,-1 0,-1 1,-1 0,0 -1,0 0,-1 0,0 0,-2 -1,0 -1,-1 -2,3 0,1 -1,1 1,0 0,1 -1,0 0,1 -1,0 1,1 0,0 -1,0 0,2 -1,0 0,-1 -1,0 0,1 -1,0 -1,-1 0,-1 -3,0 -2,1 -3,1 -1,1 0,0 -1,1 0,-1 -1,0 -1,1 -1,0 -2,1 0,0 -2,0 0,0 0,-2 1,0 1,-2 0,-1 1,-1 0,-1 0,-1 0,-2 1,-1 1,0 0,-1 2,0 0,-1 2,-2 1,0 0,-1 1,0 0,-1 -1,-1 0,-1 1,0 0,-1 1,-1 1,0 0,-1 1,0 1,-1 0,-2 1,0 0,-2 -1,-1 0,-1 0,-1 -1,0 0,-1 -1,-2 1,-1 -1,-1 1,0 0,-1 -1,0 -1,-2 -1,0 0,-1 0,-4 0,-2 -2,0 0,-1 -2,-1 0,-1 1,-2 2,-1 2,2 1,-1 3,2 1,0 2,4 1,-1 1,0 3,1 0,1 0,1 1,-1 1,0 0,-1 0,-1 0,-2 -2,0 -1,0 -4,-2 0,-2 1,-1 0,-1 1,0 -1,-1 1,-2 0,-1 0,0 0,-1 -1,-1 1,-2 -1,-3 0,-3 1,0 0,1 1,0 1,-2 1,-1 1,-2 0,-1 1,-1 0,-1 2,0 1,0 0,0 1,0 2,-1 2,1 2,0 1,-1 1,-3 1,-1 0,-1 0,-1 2,1 1,0 0,-1 -1,-1 0,-1 1,-3 1,-1 0,1 1,0 -1,-1 1,-2 0,-1 0,-1 1,0 0,-1 1,0 0,-1 1,-1 -1,0 0,-1 0,-2 1,0 -1,-1 2,-3 1,0 1,0 2,-2 3,-1 1,-2 -1,-1 0,0 0,0 z"},{"code":"PY","name":"Puducherry","d":"m 244,610 -1,0 0,-1 -2,-1 0,-1 1,0 0,-1 1,0 0,0 1,0 0,0 0,3 z m -1,-21 0,-1 -1,0 0,-1 -1,0 -1,-1 0,-1 1,1 0,0 0,-1 -1,0 0,-1 -1,0 1,-1 1,1 1,0 0,0 -1,0 0,1 1,-1 1,0 0,0 -1,3 z m 51,-106 -2,-1 1,-1 0,1 1,0 0,0 0,1 0,0 0,0 0,0 0,0 0,0 -1,0 0,0 z"},{"code":"PB","name":"Punjab","d":"m 161,115 0,2 2,2 -2,1 -2,3 -2,1 0,1 1,1 -2,2 0,0 1,0 1,0 2,2 2,1 2,3 -1,0 2,4 3,6 0,1 1,0 0,1 3,0 0,-1 1,0 0,-1 1,0 0,-1 0,1 1,2 0,1 1,-1 0,1 1,0 0,1 0,-1 0,1 1,-1 1,1 0,1 1,0 0,0 -1,1 0,1 1,0 -1,1 0,1 2,1 1,1 0,0 0,1 1,1 0,1 0,1 0,0 -1,0 0,0 -1,0 0,-1 -1,1 1,2 1,1 1,0 0,0 0,1 1,-1 0,1 1,1 -1,1 1,1 -1,1 0,1 1,1 -1,1 0,-1 -1,-1 -1,1 -1,-1 -1,1 0,1 1,0 0,1 -1,0 -1,1 -1,0 0,1 1,-1 1,1 0,0 1,0 0,2 -1,1 -1,0 0,-1 -1,1 0,0 -1,0 -1,-2 -1,0 0,1 0,1 -1,-1 0,1 -1,0 -2,0 -1,-1 0,1 0,0 1,1 -1,2 0,0 -1,0 0,2 -1,0 0,1 1,0 -3,2 -1,0 -1,1 0,0 -1,1 -2,0 -1,-2 -1,0 -1,0 -1,0 0,1 -2,0 0,1 -1,0 0,-1 -1,0 -1,-1 -1,2 -1,0 0,1 -1,0 -1,1 1,1 0,0 -2,1 0,-1 -1,-1 0,-1 1,-1 0,-1 1,-1 -1,-2 -1,0 0,1 -1,-1 0,0 -1,-1 0,-1 0,-1 0,1 -2,1 -2,-2 -1,0 0,-1 -1,0 -1,-1 -2,1 -1,0 -1,1 0,0 -3,-1 0,0 -13,-1 0,-2 2,-2 0,-2 0,0 0,-2 -2,-3 1,-1 1,0 0,-1 1,0 0,-1 1,-1 1,0 0,-1 1,0 0,-1 0,0 0,-1 1,0 2,-2 1,0 0,-1 1,0 0,0 1,-1 1,0 0,-1 1,-1 1,-1 1,-1 0,-2 1,1 1,0 0,-1 0,-1 -1,0 0,0 -1,0 0,1 -1,0 0,-1 -1,0 0,-3 1,-1 2,-4 0,-1 -1,0 1,-1 0,-1 -2,-4 0,-1 1,0 0,-2 1,-1 0,0 1,-1 1,0 0,-1 1,1 0,0 1,0 0,-1 1,-1 0,-1 1,0 2,1 2,-1 1,0 1,-1 1,1 3,-4 0,-1 -1,-2 0,0 2,0 1,0 0,1 0,0 0,1 1,-2 4,-2 1,-1 1,0 z"},{"code":"RJ","name":"Rajasthan","d":"m 121,173 0,2 -2,2 0,2 13,1 0,0 0,1 1,0 0,1 -2,2 0,1 1,0 1,-1 0,0 -1,5 1,1 -1,2 -1,0 0,0 0,1 1,0 1,1 0,1 1,0 0,-1 2,0 2,-1 2,1 1,2 1,0 1,0 1,1 1,0 2,-1 1,1 2,-1 0,1 1,0 0,-1 1,0 0,2 -1,1 1,0 0,1 1,0 0,1 2,0 0,1 -1,1 1,2 0,1 1,1 1,3 1,0 0,1 3,2 0,1 2,0 1,1 1,1 1,1 0,1 1,0 0,1 1,1 -1,0 0,-1 -1,0 -2,2 1,0 0,1 1,-1 0,0 -1,0 0,0 -1,0 0,0 -1,0 1,0 0,1 -1,0 0,0 0,0 1,0 0,1 2,0 1,0 2,1 1,-1 -1,-1 0,-1 -1,0 0,-1 -1,-1 1,-1 -1,-1 2,0 1,0 0,1 1,0 0,-1 -1,-1 1,-1 -2,-1 1,0 1,1 2,0 1,1 -1,0 0,0 1,1 -1,0 2,0 0,2 1,-1 1,0 0,-2 3,-1 0,-1 1,0 2,2 -1,3 0,2 0,0 0,2 0,0 0,2 1,1 -1,0 0,1 1,0 1,0 0,-2 2,0 0,-1 -1,0 0,-1 2,1 1,0 0,-1 1,0 0,1 1,-1 1,1 1,-1 0,0 0,0 1,0 0,2 1,1 0,1 -1,1 1,0 0,1 0,1 1,0 0,1 1,0 0,1 0,1 1,0 2,1 1,0 0,1 1,1 0,1 1,0 0,1 -1,0 0,1 -2,1 0,1 1,0 0,1 1,1 1,-1 1,1 0,0 0,-1 1,0 0,1 -2,0 -5,3 0,1 0,1 1,0 0,1 1,0 0,0 0,-1 0,1 2,0 2,-1 0,-1 1,-1 3,1 0,-1 1,1 1,0 0,1 1,0 0,-1 1,0 0,-1 2,0 0,0 1,1 -1,1 -1,0 0,1 0,0 -1,0 0,1 -2,0 0,1 -1,0 0,1 -2,0 -1,1 -1,0 0,1 -1,0 0,1 -1,0 -1,1 -1,0 -3,2 -2,0 0,1 -2,0 -1,1 -2,1 -2,0 -1,1 -1,0 -1,1 -2,1 -1,1 0,0 -1,1 -1,0 0,0 -1,0 -2,0 0,1 -1,0 -1,2 0,1 -1,0 0,1 1,1 0,3 1,2 1,0 0,1 2,1 2,0 0,1 2,0 1,0 1,1 0,-1 1,0 1,-1 3,1 0,-1 1,-1 0,0 1,1 -1,2 1,0 0,1 1,1 0,1 -1,0 0,2 -2,1 -1,-1 -2,0 -1,1 -1,0 -2,-1 -3,2 1,2 1,0 0,1 1,0 0,1 -2,0 -1,0 1,2 1,0 1,0 0,1 1,0 1,2 0,2 0,1 0,0 -1,1 -1,0 -1,-1 0,-1 -1,0 0,-1 -1,0 1,2 0,3 1,2 1,1 -1,0 0,1 -1,0 -1,0 -1,-1 -1,0 -1,-1 1,-1 0,-1 -2,1 0,0 -1,0 0,0 -1,1 0,0 -1,0 -1,-2 0,0 -1,0 0,0 -2,-1 -1,1 -1,0 0,-2 0,-1 0,0 -1,1 0,1 -1,1 0,2 -2,0 -2,1 0,2 -2,1 0,0 -1,0 0,0 -1,-1 -1,0 0,1 1,0 0,1 -1,0 0,1 -1,-1 -1,0 -1,-1 0,0 0,0 -2,-1 0,-1 1,-2 1,1 0,1 1,0 1,-1 1,1 1,-1 0,-1 1,0 0,-1 -1,0 0,-1 -1,0 1,-2 1,-1 0,-1 -1,0 -1,-1 0,-1 1,0 0,0 1,-1 1,1 1,-1 0,-1 0,0 1,-1 0,0 0,0 -1,-1 -1,0 0,0 0,-1 0,0 0,-1 -2,-1 -3,2 -1,-1 -3,1 -4,-1 -1,0 -1,-1 0,-1 1,-1 -1,-1 0,-1 0,0 1,0 0,1 1,0 1,1 2,-1 0,-1 -2,0 0,0 -1,0 1,-1 -1,-1 0,0 1,2 0,-1 0,-1 1,0 0,0 -4,0 0,1 -1,1 0,2 -1,0 0,1 -3,-1 0,-1 -1,0 0,0 0,-1 0,1 1,2 0,1 0,0 1,1 2,0 0,1 -1,10e-4 0,1 -1,0 0,1 -1,0 -2,-3 -1,2 1,0 -1,1 0,1 -1,0 0,1 -1,1 1,1 1,0 0,1 1,0 -1,2 0,1 -1,1 2,0 1,0 0,1 -1,0 2,4 -1,2 0,1 1,3 -1,1 1,1 -1,0 -1,2 -1,0 0,0 -1,1 -1,0 -1,1 -1,0 -1,1 0,1 -1,1 1,1 0,0 2,1 1,0 0,1 -1,0 1,0 0,0 -1,0 -1,0 -1,1 -1,0 -1,1 -3,-1 -1,1 0,0 -1,-1 0,-1 -1,-2 -1,0 -1,1 -1,-1 0,-2 -1,-1 -1,0 0,-1 -1,0 0,-1 0,0 0,1 -1,0 -1,-3 -1,0 0,-1 -1,1 0,-1 -1,0 0,0 1,-1 0,-1 0,-2 -2,-1 -1,1 0,-2 -1,0 -1,-2 -1,0 0,0 0,-2 1,-2 0,-1 0,-1 -1,-1 0,-1 -1,0 0,1 -1,1 -1,0 -1,-1 1,-1 -2,-1 -1,-1 1,-3 1,0 0,-1 0,0 0,-1 0,0 -1,1 -2,-1 0,-1 0,-2 -1,1 -1,0 0,0 -1,2 1,0 -1,1 -1,-1 -3,0 -1,-1 0,-1 -2,0 -1,-1 -1,1 0,1 -1,0 -1,-1 0,-1 0,0 -1,0 -1,-1 0,0 -1,0 -1,-1 1,0 1,0 1,-1 -1,0 -2,-1 0,0 -1,0 -2,-1 0,-1 -1,0 -2,2 -1,-1 -1,0 0,2 -1,0 0,-1 -3,1 -1,-1 -3,0 -2,1 -1,-1 -1,1 -4,-2 0,0 -3,-6 -1,-5 -3,-3 0,-1 -1,-2 0,-3 0,-4 -1,0 -2,1 -3,0 -3,-1 -4,-6 0,-3 2,-4 0,-6 0,-1 -2,-1 -4,0 -1,0 -2,-1 -4,-2 -1,-1 1,-5 1,-4 6,-6 2,-2 2,-1 2,-5 1,-2 4,-4 2,-1 2,0 2,3 0,2 2,3 3,0 8,-3 3,-1 5,0 5,-2 1,-4 1,-2 4,-4 2,-7 2,-2 7,-4 5,-2 1,-3 2,-2 4,-7 3,-9 5,-2 4,-1 z"},{"code":"SK","name":"Sikkim","d":"m 428,223 0,1 2,0 2,1 0,2 1,0 1,1 -1,1 0,3 -2,2 1,4 2,2 0,1 -2,1 0,1 -1,1 0,0 -1,0 -1,-1 -1,0 -1,-1 -1,0 -1,0 0,1 -2,2 -2,-1 0,-1 -2,0 -1,0 -1,0 -1,-1 0,-1 -1,0 0,0 1,-3 -1,-1 0,-1 1,-1 -1,-2 3,-7 -1,-1 1,0 0,0 -1,-1 0,-2 0,0 1,0 1,-1 0,0 2,-1 1,0 2,-2 1,0 0,-1 1,0 0,-1 z"},{"code":"TN","name":"Tamil Nadu","d":"m 233,641 0,0 0,1 0,0 2,2 -3,-2 -2,0 0,0 0,0 1,0 1,-1 z m -23,-73 0,1 -1,1 2,0 1,1 2,1 2,0 0,-1 1,0 0,-1 0,0 0,0 0,1 0,0 0,-1 1,-1 1,-3 0,0 -1,-1 1,-1 1,0 0,-1 1,0 3,-1 0,1 1,0 -1,0 0,-1 1,0 2,1 2,0 1,-2 1,0 0,-1 1,0 1,1 1,-1 0,-1 2,-1 0,0 1,0 0,0 -1,0 0,-1 -1,0 1,0 2,0 0,1 1,0 2,-1 0,1 0,0 0,1 1,0 0,1 1,-1 -1,-1 1,-1 1,0 0,0 1,0 2,-1 1,-1 0,-1 1,0 0,-1 1,0 0,-1 1,0 0,0 -1,0 0,0 2,0 2,1 2,0 1,2 1,0 0,-1 0,0 1,3 -1,3 -1,8 -2,7 -6,9 -1,3 0,0 -1,0 -1,1 0,-1 1,0 0,0 -1,0 -1,-1 -1,1 0,0 0,0 0,0 1,0 0,1 1,0 0,1 0,0 -1,-1 0,1 1,1 1,0 0,1 1,0 0,1 0,0 -1,5 2,4 0,8 0,0 -1,0 0,0 -1,0 0,1 -1,0 0,1 2,1 0,1 1,0 0,0 1,11 -1,0 -2,0 -7,-1 -2,1 -1,2 0,1 1,1 -2,2 -1,2 -3,3 -1,2 -1,3 1,2 3,2 3,0 -2,0 -3,0 -2,0 -3,1 0,0 -1,0 0,0 0,0 -2,1 -4,0 -4,3 -1,2 0,2 1,0 1,1 -1,0 -1,2 0,1 1,0 0,2 -1,2 0,1 0,0 -6,3 -1,2 -4,1 -1,1 -5,-1 -5,-4 0,0 1,-1 1,0 -1,-1 2,-1 0,-1 1,0 0,-1 -2,-4 0,0 1,-1 1,-2 -1,-1 -1,0 0,-1 -1,-1 1,-1 0,-1 1,-1 0,-1 1,-1 0,-2 0,-1 1,0 0,-2 1,0 0,-1 -1,-1 0,-1 0,1 0,-1 -1,1 -1,-1 -1,0 1,-2 0,0 0,-1 1,0 -1,-1 0,-1 -1,0 1,-2 1,0 0,-1 -1,-2 2,-1 0,-2 -1,0 0,-1 -1,-1 0,-1 -1,0 -2,1 0,1 -1,1 -1,0 -1,-1 0,0 -1,0 0,0 0,-1 -1,-1 0,-4 -1,-1 1,0 0,-1 1,-2 0,-1 -1,0 0,-1 -4,-1 1,-2 2,0 -1,0 0,-2 -1,0 1,-1 -1,0 -2,1 -3,0 -1,0 0,-1 2,-1 0,-1 -1,0 -1,-1 -1,-1 -2,-1 0,0 -1,-1 -1,0 0,-2 1,-1 1,1 1,0 1,-1 1,0 0,-1 0,0 1,0 1,-1 1,1 0,1 4,0 1,0 0,0 0,-1 0,-1 1,-3 1,0 0,-1 1,0 1,0 0,0 1,0 0,1 1,0 0,-1 3,0 0,0 1,0 1,1 1,0 1,1 1,-2 0,-1 1,0 0,-1 4,0 1,-2 2,-2 -1,-1 -5,-1 0,-1 2,0 1,-2 0,-1 0,-1 -1,0 1,-1 -1,0 0,-1 1,-1 0,-1 1,0 1,1 1,-1 1,0 1,-3 0,-1 3,-1 0,0 -1,1 0,0 0,-1 1,1 0,0 0,-1 1,0 2,2 2,0 z"},{"code":"TG","name":"Telangana","d":"m 196,448 0,-1 -1,-1 1,-2 -1,0 1,0 -1,0 1,0 1,0 0,-2 1,0 0,1 2,-1 0,-3 1,-1 1,1 1,-3 2,0 -1,-2 -1,0 0,-1 -1,0 0,-1 -1,0 0,-1 0,-1 1,0 0,-1 1,0 0,-1 1,-1 0,0 0,-1 1,0 -1,0 0,0 2,-1 2,2 0,1 1,0 2,0 1,-2 0,-2 3,-1 -1,-2 1,0 0,-1 -1,-1 0,-1 1,-1 0,-2 -1,-1 -1,0 1,-1 0,1 1,0 0,1 2,0 0,1 1,-1 2,0 2,1 1,0 1,0 0,2 1,0 1,0 0,1 -1,1 1,0 1,0 2,0 2,1 1,0 0,-1 1,-1 0,-2 1,0 0,1 1,0 2,2 2,-1 0,1 1,0 1,-2 2,-1 1,0 1,1 2,2 1,1 0,2 -1,2 0,1 -2,1 0,2 1,0 0,1 0,4 -1,1 1,1 2,0 2,2 1,0 1,0 0,0 1,0 0,0 2,3 3,-1 3,2 0,1 1,1 0,0 1,0 0,1 1,2 1,1 -1,1 0,1 1,0 1,-1 1,1 0,0 0,1 2,-1 -1,2 2,6 1,0 2,-1 2,1 3,0 0,0 2,0 0,0 2,-1 1,0 1,-1 1,0 0,1 1,-1 0,0 1,1 0,0 -4,2 0,1 -1,2 0,0 0,1 0,2 -2,2 -1,0 -1,-1 -1,2 -2,0 0,2 -2,0 -1,1 -2,0 0,1 -1,0 0,2 -1,1 -2,-1 -2,0 0,-1 -2,-1 -1,1 0,1 -1,1 -1,0 -1,-1 -1,0 0,1 -1,1 3,1 0,-1 2,0 0,1 0,0 0,1 1,1 -1,1 -2,-1 0,-1 -1,-1 -1,1 0,-1 -1,0 0,-2 -1,-1 -1,0 0,-1 -1,1 -2,0 -1,1 0,1 1,0 1,1 0,1 -2,2 -1,0 -1,-1 -1,0 -1,-1 -3,1 -3,1 -1,1 -3,0 -1,1 0,6 -1,0 -3,-1 -2,1 0,0 0,2 -1,0 0,-1 -1,0 0,2 -1,1 -1,0 -2,-2 -1,1 -3,-1 -2,1 -1,0 0,2 -1,1 0,1 -1,0 0,0 -1,0 -1,-1 -1,1 -2,-1 -2,1 -2,0 -1,0 -1,-1 -2,0 0,0 0,-2 0,-1 0,-2 0,0 0,-1 1,-1 0,0 0,-1 0,0 1,0 1,-1 1,0 0,-1 -2,-1 -2,0 -1,0 -1,-1 -1,-1 1,0 0,0 1,0 0,-1 1,0 0,-1 2,0 0,-1 -1,0 0,-1 1,0 0,-1 -1,0 0,-2 1,0 0,-3 1,-2 -1,-2 -2,-1 1,-1 0,0 2,-1 0,0 0,-2 1,0 1,0 0,-1 -1,-1 1,0 0,-1 1,0 0,-1 1,0 0,-1 0,0 1,0 0,-1 -2,-1 0,-1 -1,0 0,-1 -1,1 0,-1 -1,0 0,-2 2,-1 0,0 -1,0 0,0 0,-1 0,0 0,-1 1,0 0,-1 1,0 0,-1 0,0 0,-1 0,-1 -1,0 -1,-1 1,-1 0,-1 -1,-1 1,-2 z"},{"code":"TR","name":"Tripura","d":"m 502,307 1,0 0,0 10e-4,1 1,2 -1,3 2,0 0,0 1,2 0,3 0,1 0,1 0,1 0,1 -1,0 0,1 0,1 -1,0 0,2 0,0 0,0 0,2 0,-1 -1,0 0,-1 0,0 -2,2 -1,0 -1,-2 0,0 0,1 1,5 -1,0 0,1 -1,0 -1,1 -2,3 1,4 0,1 -1,0 -1,2 -1,0 -1,0 -1,1 -1,0 -1,-4 0,-1 -1,0 0,-1 -1,-1 -1,0 -1,2 1,3 -1,0 -1,-2 0,-2 -1,-1 0,0 -1,0 1,-1 -1,0 -1,-3 -1,-1 0,-1 0,0 -1,-1 0,-2 1,1 0,-1 -1,0 0,-1 1,0 1,0 1,-2 -1,-1 0,-1 0,0 1,0 0,-1 0,0 0,0 0,-1 2,0 0,-2 0,-1 4,1 2,-1 1,-2 0,-1 0,0 0,1 1,1 1,0 0,-2 2,1 1,0 0,1 1,1 0,0 1,-3 0,-2 1,0 1,1 0,-2 3,0 0,-1 1,0 0,-2 0,-1 z"},{"code":"UP","name":"Uttar Pradesh","d":"m 196,168 1,0 2,2 5,2 -2,3 -1,1 -1,0 -1,1 0,1 -1,1 0,0 -1,1 0,1 -1,1 1,2 0,2 1,0 0,0 1,0 1,-1 2,0 1,2 -1,0 0,1 1,0 0,1 1,0 0,-1 1,0 1,-2 1,-1 1,0 2,-2 2,1 2,1 1,3 2,2 4,2 3,0 -1,2 -1,1 0,0 0,1 -1,0 -1,1 2,1 1,0 1,1 0,1 1,0 0,0 1,1 0,-1 2,1 0,1 1,0 0,1 1,0 2,2 1,0 0,0 0,1 1,0 0,2 2,0 1,-1 0,1 1,-1 1,0 1,-1 1,0 1,1 -1,1 1,0 0,-1 1,0 0,1 -1,0 1,0 0,0 1,1 1,0 1,-1 1,-1 0,0 1,-1 0,0 1,0 2,2 1,0 0,1 1,1 1,2 2,0 1,2 0,-1 -1,-2 1,-1 1,1 1,0 0,1 2,1 0,1 2,1 0,0 1,0 0,1 1,1 1,0 0,1 1,1 3,1 0,2 2,2 0,1 0,0 1,0 0,0 1,0 0,-1 1,0 1,1 0,1 3,2 2,0 4,3 1,0 1,-2 2,0 1,1 2,1 5,4 5,-1 0,1 1,2 0,2 4,0 1,1 2,0 3,0 2,3 1,0 1,-2 -1,-1 0,-1 0,-1 5,0 5,3 0,0 -1,1 1,0 1,0 0,0 -1,1 1,1 1,1 -1,3 2,0 -1,1 1,1 0,2 0,0 0,0 0,1 1,0 0,-1 1,0 0,1 1,0 1,-1 1,0 0,1 -1,1 0,0 0,0 1,-1 1,2 2,0 0,1 -3,1 -4,-1 0,1 -1,1 -2,0 0,1 -1,0 0,2 2,0 1,0 1,1 2,0 0,1 0,2 -1,0 -1,1 -1,0 0,2 1,1 1,0 2,2 0,1 1,0 2,1 1,0 1,1 0,1 2,0 0,1 1,0 1,1 0,1 1,1 -2,0 0,1 0,0 0,-1 0,1 -1,0 -1,-1 -1,0 0,-1 -1,0 0,2 -1,0 0,0 -2,0 0,-1 -1,-1 -1,0 -1,1 0,1 -3,2 -1,2 -1,0 1,1 -1,0 0,0 -1,1 -1,-1 -1,1 0,0 0,0 0,0 -1,0 -1,1 -1,0 -1,0 -2,2 -1,0 0,1 -1,0 0,0 0,1 -1,2 1,0 0,3 1,1 0,1 1,1 1,0 0,1 1,1 0,1 1,1 -1,2 0,0 -2,1 0,1 0,1 1,0 0,1 -2,1 1,1 -2,4 0,0 -1,1 0,1 -1,1 -1,2 -2,1 -3,0 -3,-2 0,0 0,-1 -1,0 1,-1 -1,0 -1,-1 0,-1 1,0 0,-2 0,0 0,-1 0,-2 -1,0 1,-3 0,0 0,-1 1,0 1,0 0,-1 -1,0 0,-1 -1,0 0,-1 -1,-1 -3,1 0,-1 -1,0 0,-1 -1,1 0,2 -2,-1 -1,0 0,-1 -1,0 0,0 0,0 0,-2 0,0 0,0 0,0 0,0 0,1 -1,0 0,-1 0,0 -1,-1 0,0 -1,1 -1,0 -2,-1 -1,0 -1,-1 0,-1 0,-2 0,0 -1,-1 -1,0 -1,-1 -1,0 0,-1 -1,0 0,0 1,-1 0,0 0,1 0,-1 1,-1 -1,0 0,-1 -1,0 0,1 -1,0 0,0 1,1 0,1 -2,-1 1,0 0,-1 -1,0 -1,-1 0,0 0,1 0,-1 -1,0 0,1 0,1 -1,2 0,1 -1,0 0,0 -1,-1 -1,2 -1,-1 -1,0 0,1 -1,0 0,-1 -1,0 0,0 0,0 0,0 0,0 -1,0 -1,0 0,-1 1,-1 0,-1 1,-1 0,-1 1,-1 -1,-1 -1,0 0,2 -1,-1 -2,0 1,0 0,1 1,0 0,1 -1,0 -1,0 0,-1 0,0 -1,-1 1,0 -1,-1 0,2 -1,0 0,1 -1,-1 -1,0 0,0 0,1 -1,0 -1,-1 -2,1 0,1 0,0 -1,1 -1,-1 2,-3 2,-1 -1,-2 0,0 -2,-1 0,-2 -1,-1 0,1 -1,0 0,1 -1,1 -1,0 -1,0 -1,2 -1,0 -1,1 0,-1 -1,0 1,2 -1,0 0,1 -2,-1 -3,0 0,-1 0,0 -1,-1 -2,2 -1,0 0,-1 -1,1 0,-1 0,1 0,-1 1,-1 1,0 0,0 1,-1 1,0 -1,0 -1,1 -1,-1 0,1 0,-1 0,-1 -1,0 -1,1 0,1 1,0 0,1 1,0 0,1 0,0 0,0 -1,-1 0,1 1,1 0,0 -1,0 0,-1 0,0 0,0 1,0 0,1 -1,0 0,-1 0,0 0,1 -1,0 0,-1 0,0 -1,-1 -1,1 0,0 0,-1 1,-1 -1,-1 0,-1 -1,1 0,0 0,1 -1,-1 -2,1 0,-2 0,0 0,-1 1,0 1,-1 0,-2 -1,0 -1,0 -1,3 -1,-1 0,-1 -1,0 0,0 1,0 0,0 1,-1 2,0 0,1 -1,0 1,1 1,-1 0,-1 -1,0 -1,0 1,-1 0,-1 1,0 0,-1 0,0 0,0 -1,0 0,1 -1,0 1,1 0,1 0,0 1,0 0,0 -2,0 -1,-1 0,1 1,1 1,0 -1,0 0,1 -1,0 0,-1 -1,0 0,-1 0,0 1,-1 0,0 -1,0 -1,1 -1,0 0,1 -1,0 0,1 -1,0 0,1 0,0 -1,0 0,0 -1,1 -1,0 0,0 1,0 1,-1 2,1 1,4 1,1 0,2 1,0 0,1 2,1 0,1 0,0 0,2 -1,1 0,1 1,0 2,-1 2,3 -1,0 0,0 0,1 2,1 0,2 -1,1 -1,2 -1,0 0,1 -1,-2 0,0 0,0 -1,0 -1,0 -2,-3 -2,-1 -1,2 -1,1 -1,-1 1,-1 -2,-1 0,-1 -1,-1 1,-1 0,-3 -1,-2 0,-2 -1,-1 0,-1 3,-3 0,-2 1,-1 1,0 -1,-1 1,0 -1,-1 0,-1 -1,-1 0,-1 -1,0 0,-1 -1,-1 1,-1 0,-1 1,0 1,-1 0,-1 0,-1 1,0 1,-1 2,0 1,-1 1,1 1,-1 3,-1 0,-1 -1,-2 2,-1 0,0 0,0 0,0 1,1 0,-1 1,0 0,-1 1,-1 0,-2 1,-1 -1,-1 1,0 0,-1 1,0 0,-1 1,0 0,-1 1,0 0,0 0,-1 1,0 0,0 0,0 -1,0 0,-1 1,0 0,-1 -2,0 0,-1 -1,-1 0,0 0,-1 0,0 1,-1 0,-2 -1,1 0,-1 -1,0 -1,0 -1,-1 -1,0 -1,-1 0,0 0,0 -1,1 -2,0 -2,-1 -1,-1 -1,0 -1,-1 -1,0 0,1 -1,0 0,0 0,-1 1,0 1,-1 -1,-1 0,0 -2,0 0,1 -1,0 0,1 -1,0 0,-1 -1,0 -1,-1 0,1 -3,-1 -1,1 0,1 -2,1 -2,0 0,-1 0,1 0,0 -1,0 0,-1 -1,0 0,-1 0,-1 5,-3 2,0 0,-1 -1,0 0,1 0,10e-4 -1,-1 -1,1 -1,-1 0,-1 -1,0 0,-1 2,-1 0,-1 1,0 0,-1 -1,0 0,-1 -1,-1 0,-1 -1,0 -2,-1 -1,0 0,-1 0,-1 -1,0 0,-1 -1,0 0,-1 0,-1 -1,0 1,-1 0,-1 -1,-1 0,-2 -1,0 0,0 1,-1 2,0 0,-1 1,0 0,-1 1,0 0,-1 -1,0 1,-1 -1,-1 0,-1 0,-1 0,0 0,-1 1,-1 -1,0 0,-1 1,0 0,-1 1,0 -2,-1 1,0 0,-1 -1,-1 1,0 0,-1 -3,-2 0,0 -1,-1 1,-1 -1,-1 0,-2 -1,0 -1,-2 -1,0 0,-1 -1,-1 0,0 0,-1 1,0 -1,-1 1,-1 -2,-2 0,-2 0,-1 0,0 0,-1 1,-2 -1,0 0,-1 1,0 0,-1 0,-1 -1,-2 1,0 -1,-1 1,-3 -1,-2 1,-1 1,-3 2,-2 0,-1 3,-1 0,0 1,-1 1,0 1,-2 1,-1 0,-1 0,0 0,0 z"},{"code":"UT","name":"Uttarakhand","d":"m 230,145 1,1 0,1 1,1 0,1 1,1 1,0 1,2 2,0 1,2 1,1 1,-1 1,0 1,-1 1,1 1,0 1,2 3,1 1,2 1,-1 1,1 1,0 0,1 0,1 -1,1 1,1 0,2 2,0 1,1 1,0 3,2 1,-1 3,2 2,2 4,2 0,0 -1,0 -2,1 -1,1 0,1 -2,2 0,1 -1,1 -2,0 -1,3 -1,1 -1,0 -1,1 0,2 1,1 0,1 -1,1 -1,0 0,1 -1,1 0,1 -1,0 0,1 1,0 0,1 1,1 0,3 -1,0 0,2 -1,1 -1,0 -1,1 0,2 0,1 0,0 -1,2 0,2 0,0 -1,1 0,0 -1,1 -1,1 -1,0 -1,-1 0,0 -1,0 1,0 0,-1 -1,0 0,1 -1,0 1,-1 -1,-1 -1,0 -1,1 -1,0 -1,1 0,-1 -1,1 -2,0 0,-2 -1,0 0,-1 0,0 -1,0 -2,-2 -1,0 0,-1 -1,0 0,-1 -2,-1 0,1 -1,-1 0,0 -1,0 0,-1 -1,-1 -1,0 -2,-1 1,-1 1,0 0,-1 0,0 1,-1 1,-2 -3,0 -4,-2 -2,-2 -1,-3 -2,-1 -2,-1 -2,2 -1,0 -1,1 -1,2 -1,0 0,1 -1,0 0,-1 -1,0 0,-1 1,0 -1,-2 -2,0 -1,1 -1,0 0,0 -1,0 0,-2 -1,-2 1,-1 0,-1 1,-1 0,0 1,-1 0,-1 1,-1 1,0 1,-1 2,-3 -5,-2 -2,-2 -1,0 0,0 0,-1 2,-1 3,-1 0,-1 0,-1 -1,0 -1,-1 1,-1 0,-1 -1,-1 0,-1 -1,-1 1,-1 0,-1 1,1 0,-2 -1,0 0,-1 1,0 1,1 0,0 1,-1 -1,-1 1,0 1,-2 1,-1 1,1 0,-1 1,0 1,-1 2,0 1,-1 1,0 0,-1 1,0 1,1 0,0 1,0 1,1 1,0 1,-1 1,0 0,1 3,0 0,1 1,1 3,0 0,-2 -1,-1 0,-1 0,0 0,-2 1,-1 1,-3 2,1 z"},{"code":"WB","name":"West Bengal","d":"m 425,374 1,1 0,1 -1,0 0,-1 z m 7,0 1,1 -1,0 0,-1 z m -2,0 1,1 0,1 -1,-1 0,-1 z m -4,0 1,1 -1,1 -1,-1 0,-1 0,0 z m 5,0 1,1 -1,0 0,-1 -1,-1 1,-1 z m 4,0 0,0 -1,0 0,-1 0,1 z m -8,-1 0,1 -1,-1 1,-1 z m 8,-1 0,1 0,0 0,1 -1,0 0,-1 -1,-1 0,-1 1,0 z m -4,0 0,1 -1,0 1,0 z m -10,0 1,0 0,1 -1,1 0,-2 z m 3,0 0,1 0,1 0,-1 0,-1 z m -5,0 0,0 0,0 0,0 0,1 0,1 -1,-2 0,-1 z m 18,0 1,2 -1,1 -1,-1 0,-1 1,0 z m -11,0 1,0 0,1 -1,1 -1,-1 1,0 z m 7,-1 1,1 0,1 -1,-1 0,-1 z m -10,0 0,1 0,1 0,1 -1,1 0,-2 0,-1 -1,0 0,-1 0,1 z m -4,0 1,0 1,2 0,2 0,1 -1,0 -1,0 -1,-4 z m 15,0 1,1 -1,0 0,-1 z m -12,0 0,1 0,0 0,0 0,-1 0,0 z m 13,0 1,1 -1,0 0,-1 z m -4,0 1,0 -1,1 0,2 0,0 -1,0 0,-2 -1,0 0,-1 1,0 z m -5,0 1,1 0,1 -1,-1 0,-1 z m 8,0 1,1 0,0 -1,-1 1,0 z m -8,0 0,1 0,0 0,0 0,0 z m -3,0 0,1 -1,0 0,-1 1,0 z m 5,0 1,1 0,1 0,0 0,1 -1,0 0,1 -1,0 0,-1 0,-1 z m -4,0 1,1 0,1 -1,0 0,-1 1,-1 z m -3,0 0,0 0,1 -1,-1 1,-1 z m 12,0 0,0 0,1 -1,-1 0,0 z m -4,0 0,1 -1,0 1,-2 0,0 z m 2,-1 1,1 0,1 -1,0 0,-1 1,-1 z m -7,0 0,0 0,1 -1,0 0,-1 z m -5,0 0,1 1,0 0,0 -1,0 0,1 -1,0 0,-2 1,-1 z m 11,0 0,0 1,3 -1,-1 0,-2 z m -15,0 1,1 0,2 -1,1 0,1 -1,1 -1,-1 0,-1 1,-2 1,-2 z m 14,0 1,-1 0,0 -1,2 0,-1 0,0 z m 4,-1 1,1 0,1 -1,0 0,-1 z m -7,0 1,1 0,2 -1,-2 0,-1 z m -1,0 0,0 0,1 0,-1 0,-1 z m -2,0 1,0 0,1 -1,1 -1,0 0,-2 0,0 z m 6,0 1,0 1,1 0,2 -1,-1 0,-1 z m -2,0 1,0 0,1 0,-1 z m 4,0 2,0 1,1 0,0 -1,1 -1,-2 z m -2,0 2,0 0,1 0,0 0,-1 -1,0 0,-1 z m 0,-1 0,1 1,0 0,0 -1,0 0,-1 0,0 z m -2,-1 1,0 -1,1 -1,0 1,-1 z m -11,0 -1,2 -1,0 1,-2 1,-1 z m 14,0 2,0 0,2 -1,0 -2,-1 0,-1 1,0 z m 5,-1 1,1 0,1 -1,0 -1,-2 0,-1 1,0 z m -4,-1 0,1 -2,0 2,-1 z m -1,-1 0,0 -1,0 0,1 0,0 1,-1 1,0 0,0 z m 0,-2 1,2 -1,0 -1,-1 1,0 -1,-1 0,0 z m 2,0 1,1 0,1 -1,1 0,1 0,1 0,-1 1,0 0,2 1,1 0,0 -2,-1 0,-1 0,-2 1,-1 -1,-2 1,0 1,0 z m 1,0 1,2 0,1 -1,0 1,-1 -1,-1 1,0 z m -6,0 2,1 -2,2 1,1 0,0 -1,0 -1,-2 1,-2 z m 3,1 -2,1 -1,1 0,0 0,0 2,-2 0,0 0,1 z m 2,-2 0,1 -1,0 0,0 0,0 0,0 z m -3,-1 0,1 -1,0 0,1 -1,0 -1,-1 0,-1 1,-1 z m 1,-1 1,0 0,1 1,0 0,1 -1,0 0,1 -2,-1 0,0 0,-2 0,0 z m 3,-1 0,1 1,1 -1,0 2,2 0,1 1,0 -1,1 -1,-2 -1,0 0,-1 0,-3 0,0 z m -2,-3 0,2 1,1 -1,1 -1,-3 1,-1 z m 1,-1 1,0 1,3 -1,0 0,2 -1,-1 0,-1 1,0 -1,-2 0,-2 1,0 z m -19,-108 1,0 0,1 1,1 1,0 1,0 2,0 0,1 2,1 2,-2 0,-1 1,0 1,0 1,1 1,0 1,1 1,0 0,0 2,1 0,4 1,-1 1,1 0,1 0,0 1,0 0,1 1,0 0,1 1,1 3,0 3,-1 0,1 1,0 0,1 2,0 1,1 0,0 0,0 -1,1 0,0 1,0 0,-1 1,0 1,0 0,1 1,0 1,0 0,0 0,1 0,1 0,1 0,0 0,2 0,1 -1,1 0,0 0,0 -2,1 0,1 -1,0 0,1 -1,0 0,1 0,0 0,0 1,1 -1,0 1,0 -1,1 1,0 0,0 0,0 0,0 0,-1 0,0 -1,0 0,1 -1,0 0,1 0,0 1,1 -1,0 0,0 0,0 0,1 -1,1 0,1 -1,0 0,-1 -2,0 0,-1 -1,1 -1,0 -1,-1 0,0 0,0 0,-1 -1,-1 -1,0 0,-1 0,-1 -1,-1 1,-1 -1,0 0,0 0,-1 0,-1 -1,0 -2,-2 0,1 0,0 0,1 0,1 1,0 0,0 0,0 0,1 0,1 1,0 1,0 0,1 -2,0 -1,-1 -1,0 0,0 0,1 -1,0 -1,-1 0,-1 0,0 -1,0 0,-1 -1,0 0,-1 0,0 -2,-1 0,-1 -1,0 0,1 -1,0 0,-1 -1,0 -1,-1 -1,0 0,-2 -1,1 -1,3 0,1 0,-1 2,1 1,2 -1,0 -1,-1 0,1 -1,0 0,0 -1,1 0,1 -2,1 -1,1 0,2 1,0 0,1 0,0 -1,0 -1,2 0,1 0,2 1,1 1,-1 0,0 1,-1 0,1 2,2 1,1 1,0 0,1 1,0 0,1 2,1 1,0 1,1 1,0 0,-1 1,0 0,-1 1,0 1,1 0,1 1,0 0,1 1,1 0,0 0,1 2,0 -1,1 0,1 -1,0 0,1 -1,0 -2,-1 -1,1 -1,0 0,0 -1,-1 -2,0 -1,1 -1,-1 -1,0 0,1 0,0 0,1 0,1 0,0 -1,2 0,1 -1,0 0,1 0,0 0,1 -1,-1 0,0 0,-1 -1,-1 -2,1 1,2 -1,0 0,1 0,0 0,1 -1,0 0,1 -1,1 3,4 1,1 2,1 1,1 2,0 2,1 1,1 0,-1 0,0 1,0 2,0 1,1 0,2 -1,1 0,1 0,0 0,0 1,0 0,2 1,0 0,1 -1,0 0,1 -1,0 -1,1 -2,0 1,1 -1,1 0,0 0,3 1,0 0,1 1,0 0,1 2,2 1,0 0,1 -1,0 0,1 0,1 -1,0 0,1 -1,0 0,1 2,1 0,0 0,-1 1,1 1,0 0,0 2,0 0,1 0,0 -1,1 -1,1 0,2 -1,0 0,0 0,1 1,0 0,1 0,1 1,-10e-4 0,1 0,1 -1,1 1,2 -1,2 1,0 0,1 -1,1 -1,1 0,1 0,2 1,1 -1,0 0,2 -1,1 0,1 -1,0 -1,2 0,1 -1,2 0,1 -1,1 0,0 -1,0 0,1 -1,-1 1,-1 -2,1 0,0 0,2 -1,0 0,-1 -1,0 -1,1 0,1 -1,0 -1,-3 0,-1 0,-1 1,-1 0,-1 0,-2 -1,-1 -2,0 1,-2 -1,2 -1,-1 -1,-1 0,-3 0,-1 -1,0 1,2 0,2 1,1 3,0 1,2 -3,2 0,0 -2,3 -1,1 -1,0 -2,2 -1,0 -1,1 -4,1 0,0 0,-1 0,-1 -1,0 0,-1 -2,0 0,-1 -2,-1 -1,-3 -1,0 0,1 -1,1 0,1 -1,0 -1,-1 1,-2 0,-1 -1,-1 -3,0 -1,-1 -2,0 0,-2 0,0 1,0 0,0 1,0 0,-1 0,-1 0,0 1,0 0,-1 -1,-1 0,-2 -2,-1 0,-1 1,0 0,-1 -1,-2 -2,0 -1,-2 -2,-1 -1,0 -2,-2 0,-2 1,-1 -1,-1 1,-1 0,0 1,0 0,-1 -1,0 0,-1 -2,0 0,0 -2,-1 -2,0 -1,-1 0,-1 -2,-1 0,-1 -3,0 -1,-1 -1,0 0,-2 1,-1 0,-1 1,0 -1,-1 0,-1 2,0 2,-1 -1,-1 1,-1 2,0 0,2 2,0 0,0 0,1 0,0 1,0 0,0 0,0 0,0 2,-1 0,0 0,-1 0,-1 1,-1 0,0 2,0 1,-1 2,-1 1,0 0,0 1,0 1,-2 -1,-2 1,0 1,-1 0,0 0,0 1,1 1,0 3,2 1,0 0,-1 -1,-1 1,0 0,0 1,0 1,0 0,-2 0,1 1,-1 0,-1 -1,0 0,-2 2,0 0,1 0,0 1,0 2,1 -1,-1 1,0 1,-1 0,0 0,-1 2,1 0,0 1,-1 -1,-1 3,0 0,-1 -1,-1 0,-1 1,0 1,-1 1,0 1,-2 -1,0 1,-2 0,0 0,0 0,-1 -1,-1 2,1 1,0 0,-1 -1,0 1,0 0,0 1,-1 -1,0 0,-1 -1,0 0,-1 0,-1 0,1 0,0 0,-1 0,-1 1,0 0,-1 2,-1 0,-1 -2,-2 -2,-1 0,-3 0,0 1,0 0,-1 1,-1 -2,-1 0,-1 0,0 0,-1 0,-1 1,0 1,-1 1,0 0,-1 0,0 1,-1 1,0 0,1 0,0 0,0 0,1 1,0 0,-1 -1,-1 0,-1 1,-1 0,0 0,-1 -2,-1 -1,-1 -1,0 0,-1 -1,0 1,-1 -2,0 0,-1 1,-1 0,-3 1,-1 0,1 0,0 1,0 0,-2 1,0 1,-1 1,0 2,-2 1,-1 2,-2 -1,-1 -1,0 0,0 1,-1 -1,-1 0,-1 -1,0 0,0 1,-1 0,0 -1,0 0,1 -1,-1 0,0 0,0 0,0 0,0 0,0 1,-2 1,-3 0,-2 -1,-1 0,-1 -1,-1 0,-1 -1,0 0,-1 -1,0 0,-1 -1,0 1,-2 0,-1 z"}]};

    (function (chrome, fetch) {
(() => {
  const API_BASE = 'https://eezylife-training-hub.onrender.com/api';
  const EXT_VERSION =
    (typeof window !== 'undefined' && window.__EEZY_VERSION__) ||
    (typeof chrome !== 'undefined' && chrome.runtime?.getManifest?.().version) ||
    '2.0.42';
  const EXT_SOURCE = (typeof window !== 'undefined' && window.__EEZY_SOURCE__) || 'extension';
  function getActiveVersion() {
    return (typeof window !== 'undefined' && window.__EEZY_VERSION__) || EXT_VERSION;
  }
  const pingedAsinTimes = new Map();
  let heartbeatTimer = null;
  let remoteExtMeta = null;

  function compareSemver(a = '0.0.0', b = '0.0.0') {
    const pa = String(a).replace(/^v/i, '').split('.').map(n => parseInt(n, 10) || 0);
    const pb = String(b).replace(/^v/i, '').split('.').map(n => parseInt(n, 10) || 0);
    for (let i = 0; i < Math.max(pa.length, pb.length, 3); i++) {
      const va = pa[i] || 0;
      const vb = pb[i] || 0;
      if (va < vb) return -1;
      if (va > vb) return 1;
    }
    return 0;
  }

  function applyRemoteMeta(meta) {
    if (!meta || typeof meta !== 'object') return;
    remoteExtMeta = meta;
    if (meta.selectors && typeof meta.selectors === 'object') {
      window.__EEZY_REMOTE_SELECTORS__ = meta.selectors;
    }
    if (typeof meta.remoteCss === 'string' && meta.remoteCss.trim()) {
      let styleEl = document.getElementById('eezy-remote-css');
      if (!styleEl) {
        styleEl = document.createElement('style');
        styleEl.id = 'eezy-remote-css';
        document.head.appendChild(styleEl);
      }
      if (styleEl.textContent !== meta.remoteCss) styleEl.textContent = meta.remoteCss;
    }
    const existingPill = document.getElementById('eezy-update-inline-slot');
    if (existingPill) existingPill.innerHTML = renderUpdateBannerHtml();
  }

  function renderUpdateBannerHtml() {
    return '';
  }

  async function syncRemoteExtensionMeta(force = false) {
    try {
      const cached = await chrome.storage.local.get(['eezyRemoteMeta', 'eezyRemoteMetaAt']);
      if (cached?.eezyRemoteMeta) applyRemoteMeta(cached.eezyRemoteMeta);
      const stale = !cached?.eezyRemoteMetaAt || (Date.now() - Number(cached.eezyRemoteMetaAt) > 60 * 1000);
      if (!force && !stale) return;
      const res = await fetch(`${API_BASE}/amazon/extension-meta?t=${Date.now()}`);
      if (!res || !res.ok) return;
      const meta = await res.json();
      if (meta && meta.version) {
        await chrome.storage.local.set({ eezyRemoteMeta: meta, eezyRemoteMetaAt: Date.now() });
        applyRemoteMeta(meta);
      }
    } catch (_) {}
  }

  syncRemoteExtensionMeta(false);

  async function sendExtensionPing(asin = '', isAudit = false, force = false) {
    try {
      const key = `${asin || 'home'}|${isAudit ? 1 : 0}`;
      const lastSent = pingedAsinTimes.get(key) || 0;
      if (!force && (Date.now() - lastSent) < 20000) return;
      const { eezyToken } = await chrome.storage.local.get(['eezyToken']);
      if (!eezyToken) return;
      const res = await fetch(`${API_BASE}/amazon/ext-ping`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${eezyToken}`,
        },
        body: JSON.stringify({
          version: getActiveVersion(),
          source: EXT_SOURCE,
          lastAsin: asin || '',
          isAudit,
        }),
      });
      if (res && res.status === 401) {
        await chrome.storage.local.remove(['eezyToken', 'eezyUser']);
        applyAuthState();
        return;
      }
      if (res && res.ok) {
        pingedAsinTimes.set(key, Date.now());
      }
    } catch (_) {}
  }

  function startRealtimeHeartbeat() {
    if (heartbeatTimer) clearInterval(heartbeatTimer);
    heartbeatTimer = setInterval(() => {
      if (!suiteMounted || document.visibilityState === 'hidden') return;
      sendExtensionPing(currentProduct?.asin || '', false, true);
      syncRemoteExtensionMeta(false);
    }, 60000);
    if (!window.__EEZY_HEARTBEAT_BOUND__) {
      window.__EEZY_HEARTBEAT_BOUND__ = true;
      window.addEventListener('focus', () => {
        if (!suiteMounted) return;
        sendExtensionPing(currentProduct?.asin || '', false, false);
        syncRemoteExtensionMeta(false);
      });
      document.addEventListener('visibilitychange', () => {
        if (!suiteMounted || document.visibilityState !== 'visible') return;
        sendExtensionPing(currentProduct?.asin || '', false, false);
      });
    }
  }

  const LOGO_URL =
    (typeof window !== 'undefined' && window.__EEZY_LOGO__) ||
    (typeof chrome !== 'undefined' && chrome.runtime && typeof chrome.runtime.getURL === 'function'
      ? chrome.runtime.getURL('eezylife-logo.png')
      : 'https://eezylife-training-hub.vercel.app/eezylife-logo.png');

  function logoImg(cls = 'eezy-logo-img') {
    return `<img class="${cls}" src="${LOGO_URL}" alt="Eezylife Systems" />`;
  }
  const STOP_WORDS = new Set([
    'for', 'and', 'the', 'are', 'but', 'not', 'all', 'can', 'use', 'used',
    'ideal', 'perfect', 'new', 'our', 'its', 'per', 'any', 'get', 'one', 'two',
    'with', 'from', 'that', 'this', 'your', 'have', 'will', 'more', 'very',
    'also', 'into', 'than', 'then', 'them', 'they', 'when', 'where', 'what',
    'which', 'their', 'about', 'after', 'before', 'make', 'made', 'gives',
    'india', 'amazon', 'only', 'pack', 'piece', 'pieces', 'brand', 'year',
    'years', 'free', 'best', 'good', 'high', 'great', 'easy', 'super',
    'warranty', 'approved', 'lightweight', 'instant', 'adjustable', 'design',
    'premium', 'quality', 'features', 'feature', 'suitable', 'compatible',
    'latest', 'exclusive', 'combo', 'offer', 'wider', 'luminescence',
    'warmth', 'range', 'tip', 'over', 'low', 'safety', 'switch',
  ]);

  function parseNumber(text = '') {
    const clean = String(text || '').replace(/[^0-9.]/g, '');
    const n = Number(clean);
    return Number.isFinite(n) ? n : 0;
  }

  function esc(str = '') {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function extractAsin() {
    const m = window.location.pathname.match(/\/(?:dp|gp\/product)\/([A-Z0-9]{10})/i);
    if (m) return m[1].toUpperCase();
    const input = document.querySelector('#ASIN, input[name="ASIN"]');
    if (input?.value && /^[A-Z0-9]{10}$/i.test(input.value)) return input.value.toUpperCase();
    return '';
  }

  function parseDeliveryDate(rawText = '') {
    const text = String(rawText || '').replace(/\s+/g, ' ').trim();
    if (!text) return { days: null, shortDate: '', label: 'Not listed' };
    if (/today|same day/i.test(text)) return { days: 0, shortDate: 'Today', label: 'Same Day' };
    if (/tomorrow/i.test(text)) return { days: 1, shortDate: 'Tomorrow', label: '1 day' };

    const m = text.match(/(\d{1,2})\s+(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)/i);
    if (m) {
      const day = Number(m[1]);
      const monNames = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
      const monIdx = monNames.indexOf(m[2].slice(0, 3).toLowerCase());
      if (monIdx >= 0 && day >= 1 && day <= 31) {
        const now = new Date();
        const startNow = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        let target = new Date(now.getFullYear(), monIdx, day);
        if (target.getTime() < startNow.getTime() - 7 * 86400000) {
          target = new Date(now.getFullYear() + 1, monIdx, day);
        }
        const diff = Math.round((target.getTime() - startNow.getTime()) / 86400000);
        const shortDate = `${day} ${m[2].slice(0, 3)}`;
        return {
          days: diff >= 0 ? diff : null,
          shortDate,
          label: diff >= 0 ? `${shortDate} (${diff} day${diff === 1 ? '' : 's'})` : shortDate,
        };
      }
    }
    return { days: null, shortDate: '', label: 'Standard' };
  }

  function cleanNodeText(el) {
    if (!el) return '';
    const clone = el.cloneNode(true);
    clone.querySelectorAll('script, style, noscript, template').forEach(n => n.remove());
    return (clone.textContent || '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function extractBsrEntries() {
    const entries = [];
    const seen = new Set();
    const pushMatch = (rankRaw, catRaw) => {
      const rank = Math.round(parseNumber(rankRaw));
      const cat = String(catRaw || '')
        .replace(/\(\s*See Top.*$/i, '')
        .replace(/\s+/g, ' ')
        .replace(/[:.,;-]+$/, '')
        .trim();
      if (rank <= 0 || !cat || cat.length < 2 || cat.length > 60) return;
      const key = `${rank}|${cat.toLowerCase()}`;
      if (!seen.has(key) && entries.length < 4) {
        seen.add(key);
        entries.push({ rank, category: cat });
      }
    };

    const parseChunk = text => {
      // Strip "(See Top 100 in ...)" first so "100 in Category" is never mistaken for a BSR rank!
      const clean = String(text || '')
        .replace(/\u00a0/g, ' ')
        .replace(/\(\s*See Top\s+\d+[^)]*\)/gi, ' ')
        .replace(/\s+/g, ' ');
      const rx = /#\s*([\d,]+)\s+in\s+([A-Za-z][A-Za-z0-9 &,'/-]{1,55}?)(?=\s*(?:\(|#|$|\||;|\n))/g;
      let m;
      while ((m = rx.exec(clean)) !== null && entries.length < 4) {
        if (/^See Top/i.test(m[2])) continue;
        pushMatch(m[1], m[2]);
      }
    };

    // 1. Structured table rows explicitly labeled "Best Sellers Rank" / "Bestseller"
    const rows = document.querySelectorAll(
      '#prodDetails tr, #productDetails_detailBullets_sections1 tr, #productDetails_db_sections tr, table.prodDetTable tr'
    );
    for (const tr of rows) {
      const label = cleanNodeText(tr.querySelector('th, td:first-child'));
      if (/best\s*sellers?\s*rank|bestseller/i.test(label)) {
        const valCell = tr.querySelector('td') || tr;
        parseChunk(cleanNodeText(valCell));
      }
    }

    // 2. Bullet-style detail sections
    if (entries.length === 0) {
      const containers = [
        '#detailBulletsWrapper_feature_div',
        '#detailBullets_feature_div',
        '#productDetails_detailBullets_sections1',
        '#productDetails_db_sections',
        '#prodDetails',
      ];
      for (const sel of containers) {
        const el = document.querySelector(sel);
        if (!el) continue;
        const txt = cleanNodeText(el);
        const idx = txt.search(/best\s*sellers?\s*rank/i);
        if (idx >= 0) {
          parseChunk(txt.slice(idx, idx + 320));
        }
      }
    }

    // 3. Fallback: any visible element containing "Best Sellers Rank"
    if (entries.length === 0) {
      const fullTxt = cleanNodeText(document.querySelector('#dp-container') || document.body);
      const idx = fullTxt.search(/best\s*sellers?\s*rank/i);
      if (idx >= 0) {
        parseChunk(fullTxt.slice(idx, idx + 320));
      }
    }

    return entries;
  }

  function extractAvailabilityAndBuyBox() {
    const availEl = document.querySelector('#availability');
    const preferred = availEl?.querySelector('span.a-size-medium, span.a-color-success, span.a-color-price, span.a-color-state');
    const rawAvail = cleanNodeText(preferred || availEl)
      .replace(/\{.*$/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    const oosEl = document.querySelector('#outOfStock, #availability .a-color-price, #availability .a-color-state');
    const oosText = cleanNodeText(oosEl);
    const combined = `${rawAvail} ${oosText}`.trim();

    const isOutOfStock = !!(
      (document.querySelector('#outOfStock') && document.querySelector('#outOfStock').offsetParent !== null) ||
      /currently unavailable|out of stock|we don't know when or if this item will be back|temporarily out of stock/i.test(combined)
    );

    const hasCartBtn = !!document.querySelector('#add-to-cart-button, #buy-now-button, input[name="submit.add-to-cart"], #one-click-button');
    const hasBuyBox = hasCartBtn && !isOutOfStock;
    const stockStatus = isOutOfStock ? 'out_of_stock' : (hasBuyBox ? 'in_stock' : 'no_buybox');
    const stockText = isOutOfStock
      ? (rawAvail ? rawAvail.slice(0, 48) : 'Currently unavailable')
      : (rawAvail ? rawAvail.slice(0, 48) : (hasBuyBox ? 'In stock' : 'No Buy Box'));

    return { stockText, isOutOfStock, hasBuyBox, stockStatus };
  }

  function extractPriceAndMrp(isOutOfStock = false) {
    if (isOutOfStock) {
      return { sellingPrice: 0, mrp: 0, discountPct: 0 };
    }
    const parseInr = str => {
      const s = String(str || '').replace(/\u00a0/g, ' ').replace(/,/g, '');
      const m = s.match(/(\d+(?:\.\d{1,2})?)/);
      const n = m ? Number(m[1]) : 0;
      return Number.isFinite(n) && n > 0 ? n : 0;
    };

    const priceContainers = [
      '#corePriceDisplay_desktop_feature_div',
      '#corePrice_feature_div',
      '#apex_desktop_newAccordionRow',
      '#apex_desktop',
      '#desktop_buybox',
      '#buybox',
      '#tp_price_block_total_price_ww',
    ];

    let sellingPrice = 0;

    // 1. Prefer Amazon Business "incl. GST" price when present (matches real buyer payout price)
    // Handles both "(1,149.00 incl. GST)" and "₹1,149.00 (₹1,14,900.00 /100 g) incl. GST"
    for (const sel of priceContainers) {
      const root = document.querySelector(sel);
      if (!root) continue;
      const txt = cleanNodeText(root).replace(/\u00a0/g, ' ');
      const inclMatch = txt.match(/(?:₹|Rs\.?|\()\s*([\d,]+(?:\.\d{1,2})?)\s*(?:\([^)]*\))?\s*incl\.?\s*GST/i);
      if (inclMatch) {
        const val = parseInr(inclMatch[1]);
        if (val > 0) { sellingPrice = val; break; }
      }
    }

    // 2. Standard .priceToPay / .a-price inside buybox/corePrice (never page-wide carousels)
    if (!sellingPrice) {
      const priceSelectors = [
        '#corePriceDisplay_desktop_feature_div .priceToPay .a-offscreen',
        '#corePriceDisplay_desktop_feature_div .a-price:not(.a-text-price) .a-offscreen',
        '#corePrice_feature_div .a-price:not(.a-text-price) .a-offscreen',
        '#apex_desktop .priceToPay .a-offscreen',
        '#tp_price_block_total_price_ww .a-offscreen',
        '#desktop_buybox .a-price:not(.a-text-price) .a-offscreen',
        '#buybox .a-price:not(.a-text-price) .a-offscreen',
      ];
      for (const sel of priceSelectors) {
        for (const el of document.querySelectorAll(sel)) {
          const val = parseInr(el.textContent);
          if (val > 0) { sellingPrice = val; break; }
        }
        if (sellingPrice) break;
      }
    }

    // 3. Fallback whole + fraction (Amazon Business splits price into whole + sup fraction)
    if (!sellingPrice) {
      const blocks = document.querySelectorAll(
        '#corePriceDisplay_desktop_feature_div .a-price:not(.a-text-price), #corePrice_feature_div .a-price:not(.a-text-price), #apex_desktop .priceToPay, #desktop_buybox .a-price:not(.a-text-price)'
      );
      for (const blk of blocks) {
        const whole = blk.querySelector('.a-price-whole')?.textContent || '';
        const frac = blk.querySelector('.a-price-fraction')?.textContent || '0';
        const val = parseInr(`${whole.replace(/\.$/, '')}.${frac}`);
        if (val > 0) { sellingPrice = val; break; }
      }
    }

    // 4. Last fallback: excl. GST or raw ₹ price inside buybox price display
    if (!sellingPrice) {
      for (const sel of priceContainers) {
        const root = document.querySelector(sel);
        if (!root) continue;
        const txt = cleanNodeText(root);
        const m = txt.match(/₹\s*([\d,]+(?:\.\d{1,2})?)/);
        if (m) {
          const val = parseInr(m[1]);
          if (val > 0) { sellingPrice = val; break; }
        }
      }
    }

    // MRP extraction (strict priority order so Amazon Business "incl. GST" isn't mistaken for MRP)
    const isExcludedCarousel = el =>
      !!el?.closest?.('.a-carousel, .a-carousel-card, #similarities_feature_div, #sp_detail, #sp_detail2, [data-component-type="sp-sponsored-result"], #rhf, #sims-consolidated-1_feature_div, #sims-consolidated-2_feature_div');

    let mrp = 0;
    const mrpContainers = [
      '#corePriceDisplay_desktop_feature_div',
      '#corePrice_feature_div',
      '#corePrice_desktop',
      '#apex_offerDisplay_desktop',
      '#apex_desktop',
      '#b2b_price_display_feature_div',
      '#businessPriceDisplay_feature_div',
      '#unifiedPrice_feature_div',
      '#price',
      '#desktop_buybox',
      '#centerCol',
    ];

    // Priority 1: Explicit "M.R.P.: ₹1,990" / "List Price: ₹1,990" text across all matching blocks
    for (const sel of mrpContainers) {
      for (const root of document.querySelectorAll(sel)) {
        if (isExcludedCarousel(root)) continue;
        const txt = cleanNodeText(root).replace(/\u00a0/g, ' ');
        const mrpM = txt.match(/(?:M\.?\s*R\.?\s*P\.?|List\s*Price)\s*:?\s*(?:₹|Rs\.?|INR)?\s*([\d,]+(?:\.\d{1,2})?)/i);
        if (mrpM) {
          const val = parseInr(mrpM[1]);
          if (val > sellingPrice) { mrp = val; break; }
        }
      }
      if (mrp) break;
    }

    // Priority 2: Compute from "You Save: ₹841" inside Amazon Business price table (1149 + 841 = 1990)
    if (!mrp && sellingPrice > 0) {
      for (const priceTbl of document.querySelectorAll('#corePrice_desktop, #unifiedPrice_feature_div, #price, #corePriceDisplay_desktop_feature_div, #apex_offerDisplay_desktop, #centerCol')) {
        if (isExcludedCarousel(priceTbl)) continue;
        const saveM = cleanNodeText(priceTbl).match(/You\s*Save\s*:?\s*(?:₹|Rs\.?)?\s*([\d,]+(?:\.\d{1,2})?)/i);
        if (saveM) {
          const saveVal = parseInr(saveM[1]);
          if (saveVal > 0 && saveVal < sellingPrice * 10) { mrp = Math.round(sellingPrice + saveVal); break; }
        }
      }
    }

    // Priority 3: Strikethrough MRP elements strictly greater than sellingPrice
    if (!mrp) {
      const mrpSelectors = [
        '#corePriceDisplay_desktop_feature_div .basisPrice .a-offscreen',
        '#corePriceDisplay_desktop_feature_div .basisPrice',
        '#corePriceDisplay_desktop_feature_div .a-text-price .a-offscreen',
        '#corePriceDisplay_desktop_feature_div span[data-a-strike="true"] .a-offscreen',
        '#corePriceDisplay_desktop_feature_div span[data-a-strike="true"]',
        '#corePrice_feature_div .basisPrice .a-offscreen',
        '#corePrice_feature_div .basisPrice',
        '#corePrice_feature_div .a-text-price .a-offscreen',
        '#corePrice_feature_div span[data-a-strike="true"] .a-offscreen',
        '#corePrice_feature_div span[data-a-strike="true"]',
        '#corePrice_desktop span.priceBlockStrikePriceString',
        '#corePrice_desktop .a-text-strike',
        '#apex_offerDisplay_desktop .basisPrice .a-offscreen',
        '#apex_offerDisplay_desktop .basisPrice',
        '#apex_offerDisplay_desktop .a-text-price .a-offscreen',
        '#apex_offerDisplay_desktop span[data-a-strike="true"] .a-offscreen',
        '#apex_offerDisplay_desktop span[data-a-strike="true"]',
        '#apex_desktop .basisPrice .a-offscreen',
        '#apex_desktop .basisPrice',
        '#apex_desktop span[data-a-strike="true"] .a-offscreen',
        '#apex_desktop span[data-a-strike="true"]',
        '#unifiedPrice_feature_div .a-text-strike',
        '#price table.a-lineitem .a-text-strike',
        '#centerCol .basisPrice .a-offscreen',
        '#centerCol .basisPrice',
        '#centerCol .a-text-strike',
        '#centerCol .a-text-price .a-offscreen',
        'span.priceBlockStrikePriceString',
      ];
      for (const sel of mrpSelectors) {
        for (const el of document.querySelectorAll(sel)) {
          if (isExcludedCarousel(el)) continue;
          const val = parseInr(el.textContent);
          if (val > sellingPrice) { mrp = val; break; }
        }
        if (mrp) break;
      }
    }

    // Priority 4: Compute MRP from "-42%" savingsPercentage badge if still 0
    if (!mrp && sellingPrice > 0) {
      const pctEl = document.querySelector('#corePriceDisplay_desktop_feature_div .savingsPercentage, #apex_offerDisplay_desktop .savingsPercentage, #centerCol .savingsPercentage');
      if (pctEl && !isExcludedCarousel(pctEl)) {
        const pm = cleanNodeText(pctEl).match(/-?\s*(\d{1,2})\s*%/);
        const pct = pm ? Number(pm[1]) : 0;
        if (pct >= 1 && pct <= 90) {
          mrp = Math.round(sellingPrice / (1 - pct / 100));
        }
      }
    }

    const discountPct = sellingPrice > 0 && mrp > sellingPrice
      ? Math.round(((mrp - sellingPrice) / mrp) * 100)
      : 0;

    return { sellingPrice, mrp, discountPct };
  }

  function extractSoldBy() {
    const cleanSeller = raw => {
      const s = String(raw || '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
      if (!s || s.length < 2) return '';
      if (/^(details|learn more|see details|not shown|amazon\.in|sold by)$/i.test(s)) return '';
      return s.replace(/^Sold by\s*/i, '').replace(/\s+and Fulfilled.*$/i, '').replace(/\.$/, '').trim();
    };

    const directSelectors = [
      '#sellerProfileTriggerId',
      '#merchantInfoFeature_feature_div .offer-display-feature-text-message',
      '#merchantInfoFeature_feature_div a[href*="seller="]',
      '.tabular-buybox-text[tabular-attribute-name="Sold by"] a',
      '.tabular-buybox-text[tabular-attribute-name="Sold by"] span',
      '#merchant-info a',
      '#fulfilledByThirdParty_feature_div a',
    ];
    for (const sel of directSelectors) {
      for (const el of document.querySelectorAll(sel)) {
        const val = cleanSeller(cleanNodeText(el));
        if (val) return val;
      }
    }

    // Buybox row pairs where label is "Sold by"
    const containers = document.querySelectorAll('#merchantInfoFeature_feature_div, #tabular-buybox, #buybox, #desktop_buybox, #rightCol');
    for (const c of containers) {
      const txt = cleanNodeText(c);
      const m = txt.match(/Sold by\s+([A-Za-z0-9][A-Za-z0-9 &.,'()/-]{1,50}?)(?=\s+(?:and\s+Fulfilled|Ships from|Delivered|Details|Returns|Payment|Gift|Fulfilled)|[.;|\n]|$)/i);
      if (m) {
        const val = cleanSeller(m[1]);
        if (val) return val;
      }
    }

    return 'Not shown';
  }

  function extractStockText() {
    return extractAvailabilityAndBuyBox().stockText;
  }

  function extractKeywordRows(title = '', bullets = [], description = '') {
    const splitClauses = s => String(s || '').split(/[|,;/()\n]+/);
    const cleanTokens = s =>
      String(s || '')
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, ' ')
        .split(/\s+/)
        .filter(w => w.length >= 3 && !STOP_WORDS.has(w) && !/^\d+$/.test(w));

    const tClauses = splitClauses(title).map(cleanTokens).filter(a => a.length > 0);
    const bClauses = bullets.flatMap(b => splitClauses(b)).map(cleanTokens).filter(a => a.length > 0);
    const tWords = tClauses.flat();
    const bWords = bClauses.flat();
    const dWords = cleanTokens(description);

    const tSet = new Set(tWords);
    const bSet = new Set(bWords);
    const dSet = new Set(dWords);
    const bJoined = bullets.join(' ').toLowerCase();
    const dJoined = description.toLowerCase();

    const map = new Map();
    function add(term, ngram, inT, inB, inD) {
      if (!term || term.length < 3) return;
      const cur = map.get(term) || { term, ngram, count: 0, inT: false, inB: false, inD: false };
      cur.count += 1;
      cur.inT = cur.inT || inT;
      cur.inB = cur.inB || inB;
      cur.inD = cur.inD || inD;
      map.set(term, cur);
    }

    // Prioritize high-intent 2-gram & 3-gram phrases from clean title/bullet clauses
    const addNgrams = (clauses, fromTitle, fromBullets) => {
      for (const arr of clauses) {
        for (let i = 0; i < arr.length - 1; i++) {
          if (arr[i] === arr[i + 1]) continue;
          const bi = `${arr[i]} ${arr[i + 1]}`;
          add(bi, 2, fromTitle || title.toLowerCase().includes(bi), fromBullets || bJoined.includes(bi), dJoined.includes(bi));
          if (i < arr.length - 2 && arr[i + 2] !== arr[i + 1] && arr[i + 2] !== arr[i]) {
            const tri = `${arr[i]} ${arr[i + 1]} ${arr[i + 2]}`;
            add(tri, 3, fromTitle || title.toLowerCase().includes(tri), fromBullets || bJoined.includes(tri), dJoined.includes(tri));
          }
        }
      }
    };
    addNgrams(tClauses, true, false);
    addNgrams(bClauses, false, true);

    // Core 1-grams (category nouns) as broader discovery terms
    for (const w of tWords) add(w, 1, true, bSet.has(w), dSet.has(w));
    for (const w of bWords) add(w, 1, tSet.has(w), true, dSet.has(w));
    for (const w of dWords) add(w, 1, tSet.has(w), bSet.has(w), true);

    return Array.from(map.values())
      .map(row => {
        const phraseBoost = row.ngram === 3 ? 6 : row.ngram === 2 ? 4 : 0;
        const weight = (row.inT ? 5 : 0) + (row.inB ? 3 : 0) + (row.inD ? 1 : 0) + phraseBoost + Math.min(row.count, 4);
        const relevancy = weight >= 11 ? 'Very High' : weight >= 7 ? 'High' : 'Medium';
        return { ...row, weight, relevancy };
      })
      .sort((a, b) => b.weight - a.weight || b.ngram - a.ngram || b.count - a.count)
      .slice(0, 60);
  }

  function buildSearchTerms250(rows = []) {
    const seen = new Set();
    let out = '';
    for (const r of rows) {
      if (r.ngram !== 1) continue;
      if (seen.has(r.term)) continue;
      seen.add(r.term);
      const next = out ? `${out} ${r.term}` : r.term;
      if (new Blob([next]).size > 249) break;
      out = next;
    }
    return out;
  }

  function extractMainImage() {
    const candidates = [
      document.querySelector('#landingImage'),
      document.querySelector('#imgTagWrapperId img'),
      document.querySelector('#main-image-container img[data-old-hires]'),
      document.querySelector('#main-image-container img.a-dynamic-image'),
      document.querySelector('img[data-old-hires]'),
    ];
    for (const img of candidates) {
      if (!img) continue;
      const hi = (img.getAttribute('data-old-hires') || '').trim();
      if (/^https?:\/\//i.test(hi)) return hi;
      const src = (img.getAttribute('src') || '').trim();
      if (/^https?:\/\//i.test(src) && !/data:image|transparent-pixel|grey-pixel/i.test(src)) return src;
    }
    return '';
  }

  function parseReviewsFromDoc(doc = document) {
    const selectors = [
      'li[data-hook="review"]',
      'div[data-hook="review"]',
      '[data-hook="review"]',
      '#cm-cr-dp-review-list .review',
      '#cm_cr-review_list .review',
      '#reviewsMedley .review',
      '.cr-widget-FocalReviews [data-hook="review"]',
      '[id^="customer_review-"]',
      '.a-section.review.aok-relative',
    ];
    const seenIds = new Set();
    const nodes = [];
    for (const sel of selectors) {
      for (const el of doc.querySelectorAll(sel)) {
        const key = el.id || cleanNodeText(el).slice(0, 90);
        if (!key || seenIds.has(key)) continue;
        seenIds.add(key);
        nodes.push(el);
        if (nodes.length >= 20) break;
      }
      if (nodes.length >= 20) break;
    }

    const items = nodes.map(el => {
      const rNode = el.querySelector(
        '[data-hook="review-star-rating"], [data-hook="cmps-review-star-rating"], .a-icon-star .a-icon-alt, .review-rating, i[data-hook="review-star-rating"]'
      );
      const rStr = (rNode?.textContent || rNode?.getAttribute('aria-label') || '');
      const rMatch = rStr.match(/([\d.]+)/);
      const stars = rMatch ? Number(rMatch[1]) : 0;

      const titleEl = el.querySelector(
        '[data-hook="review-title"] span:not(.a-letter-space):last-child, [data-hook="review-title"] a, [data-hook="review-title"], .review-title'
      );
      const title = cleanNodeText(titleEl).replace(/^[\d.]+\s*out of\s*5\s*stars\s*/i, '').trim();

      const bodyEl = el.querySelector(
        '[data-hook="review-body"] span, [data-hook="review-body"], [data-hook="review-collapsed"], .review-text-content'
      );
      const body = cleanNodeText(bodyEl).replace(/\s*Read more\s*$/i, '').slice(0, 420);

      const dateText = cleanNodeText(el.querySelector('[data-hook="review-date"]'));
      const verified = !!el.querySelector('[data-hook="avp-badge"]');
      return { stars, title: title || 'Customer Review', body, dateText, verified };
    }).filter(r => r.body && r.body.length > 4);

    // Star distribution histogram (supports visible text AND Amazon aria-label!)
    const histMap = new Map();
    const putHist = (star, pct) => {
      const s = Number(star);
      const p = Math.min(100, Math.max(0, Number(pct)));
      if (s >= 1 && s <= 5 && !histMap.has(s)) histMap.set(s, p);
    };

    const histNodes = doc.querySelectorAll(
      '#histogramTable a, #histogramTable tr, #histogramTable li, ul.histogram li, [data-hook="rating-histogram"] li, a[aria-label*="percent of reviews have"], a[aria-label*="% of reviews have"]'
    );
    for (const row of histNodes) {
      const aria = row.getAttribute('aria-label') || '';
      const txt = aria || cleanNodeText(row);
      let m = txt.match(/(\d{1,3})\s*(?:%|percent).*?([1-5])\s*star/i);
      if (m) { putHist(m[2], m[1]); continue; }
      m = txt.match(/([1-5])\s*star.*?(\d{1,3})\s*(?:%|percent)/i);
      if (m) { putHist(m[1], m[2]); continue; }
    }
    const histogram = Array.from(histMap.entries())
      .map(([star, pct]) => ({ star, pct }))
      .sort((a, b) => b.star - a.star);

    // Full Customer Summary (no harsh 320-char cutoff)
    const summaryEl = doc.querySelector(
      '#product-summary p, [data-testid="overall-summary"] p, [data-testid="overall-summary"], [data-hook="cr-insights-widget-summary"]'
    );
    const summary = cleanNodeText(summaryEl).slice(0, 1200);

    // "Customers say" topic sentiment chips (filters noise + infers sentiment from summary text)
    const topics = [];
    const seenTopics = new Set();
    const summaryLower = summary.toLowerCase();
    const sentences = summary.split(/(?<=[.!?])\s+/).filter(Boolean);
    const topicNodes = doc.querySelectorAll(
      '[data-hook="cr-insights-widget-aspects"] a, [data-hook="cr-insights-widget-aspects"] button, #cr-dp-summarization-attributes .cr-lighthouse-term, [data-testid^="aspect-"]'
    );
    for (const t of topicNodes) {
      const rawLabel = cleanNodeText(t).replace(/\s+/g, ' ').trim();
      if (!rawLabel || /^select to learn more$/i.test(rawLabel) || /^learn more$/i.test(rawLabel)) continue;
      const countMatch = rawLabel.match(/\((\d+)\)\s*$/);
      const mentions = countMatch ? Number(countMatch[1]) : 0;
      const cleanName = rawLabel.replace(/\s*\(\d+\)\s*$/, '').trim();
      if (!cleanName || cleanName.length < 2 || cleanName.length > 32 || seenTopics.has(cleanName.toLowerCase())) continue;
      seenTopics.add(cleanName.toLowerCase());

      const cls = `${t.className || ''} ${t.getAttribute('data-sentiment') || ''}`;
      let sentiment = 'neutral';
      if (/positive|good|great/i.test(cls)) sentiment = 'pos';
      else if (/negative|bad|poor/i.test(cls)) sentiment = 'neg';
      else if (/mixed/i.test(cls)) sentiment = 'mix';

      // If Amazon didn't put a sentiment class, derive accurately from the summary sentence mentioning this topic
      const matchingSentence = sentences.find(s => s.toLowerCase().includes(cleanName.toLowerCase())) || '';
      if (sentiment === 'neutral' && matchingSentence) {
        const sl = matchingSentence.toLowerCase();
        if (/\bmixed\b|\bsome\b.*\bothers\b|\bhowever\b/.test(sl)) sentiment = 'mix';
        else if (/\bnegative\b|\bconcern\b|\bbroke\b|\bpoor\b|\binefficient\b|\bissue\b|\bproblem\b|\bfail\b|\bnot good\b|\bwaste\b/.test(sl)) sentiment = 'neg';
        else if (/\bpositive\b|\bgood\b|\bgreat\b|\bexcellent\b|\blove\b|\beffective\b|\bwell\b|\bsatisfied\b|\bquiet\b/.test(sl)) sentiment = 'pos';
      } else if (sentiment === 'neutral' && summaryLower.includes(cleanName.toLowerCase())) {
        sentiment = 'mix';
      }

      topics.push({ label: cleanName, mentions, sentiment, quote: matchingSentence });
      if (topics.length >= 12) break;
    }

    const positive = items.filter(r => r.stars >= 4).length;
    const critical = items.filter(r => r.stars > 0 && r.stars <= 3).length;
    return { items, positive, critical, histogram, summary, topics };
  }

  function scrapeReviews() {
    return parseReviewsFromDoc(document);
  }

  const fetchedReviewCache = new Map();
  let reviewsLoading = false;
  let reviewsNote = '';

  async function fetchLiveReviewsForAsin(asin, force = false) {
    if (!asin) return;
    if (!force && fetchedReviewCache.has(asin)) {
      const cached = fetchedReviewCache.get(asin);
      if (currentProduct && cached) {
        currentProduct.reviews = cached;
        if (modalOpen && activeModalTab === 'reviews') renderModal();
      }
      return;
    }
    reviewsLoading = true;
    reviewsNote = 'Fetching live customer reviews from Amazon.in…';
    if (modalOpen && activeModalTab === 'reviews') renderModal();

    try {
      const url = `${window.location.origin}/product-reviews/${asin}/?ie=UTF8&reviewerType=all_reviews&pageNumber=1`;
      const res = await window.fetch(url, { credentials: 'include' });
      const html = await res.text();
      if (/ap\/signin|validateCaptcha/i.test(res.url || '') || /Type the characters you see/i.test(html)) {
        reviewsNote = 'Live review cards require Amazon verification; showing full verified summary & sentiment breakdown below.';
        return;
      }
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const parsed = parseReviewsFromDoc(doc);
      const base = currentProduct?.reviews || { items: [], positive: 0, critical: 0, histogram: [], summary: '', topics: [] };
      const merged = {
        items: parsed.items.length > 0 ? parsed.items : base.items,
        positive: parsed.items.length > 0 ? parsed.positive : base.positive,
        critical: parsed.items.length > 0 ? parsed.critical : base.critical,
        histogram: parsed.histogram.length > 0 ? parsed.histogram : base.histogram,
        summary: base.summary || parsed.summary,
        topics: base.topics?.length ? base.topics : parsed.topics,
      };
      fetchedReviewCache.set(asin, merged);
      if (currentProduct) currentProduct.reviews = merged;
      reviewsNote = merged.items.length > 0
        ? `Loaded ${merged.items.length} real customer reviews directly from Amazon.in.`
        : 'Showing live Amazon.in summary, sentiment topics & rating insights below.';
    } catch (_) {
      reviewsNote = 'Showing live Amazon.in summary, sentiment topics & rating insights below.';
    } finally {
      reviewsLoading = false;
      if (modalOpen && activeModalTab === 'reviews') renderModal();
    }
  }

  const INDIA_STATE_META = {
    JK: { name: 'Jammu & Kashmir', capital: 'Srinagar', pin: '190001' },
    HP: { name: 'Himachal Pradesh', capital: 'Shimla', pin: '171001' },
    PB: { name: 'Punjab', capital: 'Chandigarh', pin: '141001' },
    CH: { name: 'Chandigarh', capital: 'Chandigarh', pin: '160001' },
    UT: { name: 'Uttarakhand', capital: 'Dehradun', pin: '248001' },
    HR: { name: 'Haryana', capital: 'Chandigarh', pin: '122001' },
    DL: { name: 'Delhi NCR', capital: 'New Delhi', pin: '110001' },
    UP: { name: 'Uttar Pradesh', capital: 'Lucknow', pin: '226001' },
    RJ: { name: 'Rajasthan', capital: 'Jaipur', pin: '302001' },
    MP: { name: 'Madhya Pradesh', capital: 'Bhopal', pin: '462001' },
    BR: { name: 'Bihar', capital: 'Patna', pin: '800001' },
    SK: { name: 'Sikkim', capital: 'Gangtok', pin: '737101' },
    AS: { name: 'Assam', capital: 'Dispur', pin: '781001' },
    AR: { name: 'Arunachal Pradesh', capital: 'Itanagar', pin: '791111' },
    GJ: { name: 'Gujarat', capital: 'Gandhinagar', pin: '382010' },
    CT: { name: 'Chhattisgarh', capital: 'Raipur', pin: '492001' },
    JH: { name: 'Jharkhand', capital: 'Ranchi', pin: '834001' },
    WB: { name: 'West Bengal', capital: 'Kolkata', pin: '700001' },
    ML: { name: 'Meghalaya', capital: 'Shillong', pin: '793001' },
    NL: { name: 'Nagaland', capital: 'Kohima', pin: '797001' },
    MH: { name: 'Maharashtra', capital: 'Mumbai', pin: '400001' },
    OR: { name: 'Odisha', capital: 'Bhubaneswar', pin: '751001' },
    TR: { name: 'Tripura', capital: 'Agartala', pin: '799001' },
    MN: { name: 'Manipur', capital: 'Imphal', pin: '795001' },
    GA: { name: 'Goa', capital: 'Panaji', pin: '403001' },
    TG: { name: 'Telangana', capital: 'Hyderabad', pin: '500001' },
    MZ: { name: 'Mizoram', capital: 'Aizawl', pin: '796001' },
    KA: { name: 'Karnataka', capital: 'Bengaluru', pin: '560001' },
    AP: { name: 'Andhra Pradesh', capital: 'Amaravati', pin: '522001' },
    KL: { name: 'Kerala', capital: 'Thiruvananthapuram', pin: '695001' },
    TN: { name: 'Tamil Nadu', capital: 'Chennai', pin: '600001' },
    PY: { name: 'Puducherry', capital: 'Puducherry', pin: '605001' },
    AN: { name: 'Andaman & Nicobar', capital: 'Port Blair', pin: '744101' },
    DN: { name: 'Dadra & Nagar Haveli', capital: 'Silvassa', pin: '396230' },
    DD: { name: 'Daman & Diu', capital: 'Daman', pin: '396210' },
    LD: { name: 'Lakshadweep', capital: 'Kavaratti', pin: '682555' },
  };
  const INDIA_STATES = Object.entries(INDIA_STATE_META).map(([code, m]) => ({ code, ...m }));

  function pincodeToStateCode(pin = '') {
    const clean = String(pin || '').replace(/\D/g, '');
    if (clean.length < 2) return '';
    const p2 = clean.slice(0, 2);
    const p3 = clean.slice(0, 3);
    const n = Number(p2);
    if (p2 === '11') return 'DL';
    if (n >= 12 && n <= 13) return 'HR';
    if (p3 === '160') return 'CH';
    if (n >= 14 && n <= 16) return 'PB';
    if (p2 === '17') return 'HP';
    if (n >= 18 && n <= 19) return 'JK';
    if (p3 === '248' || p3 === '249' || p3 === '263' || p3 === '262') return 'UT';
    if (n >= 20 && n <= 28) return 'UP';
    if (n >= 30 && n <= 34) return 'RJ';
    if (n >= 36 && n <= 39) return 'GJ';
    if (p3 === '403') return 'GA';
    if (n >= 40 && n <= 44) return 'MH';
    if (n >= 45 && n <= 48) return 'MP';
    if (p2 === '49') return 'CT';
    if (p2 === '50') return 'TG';
    if (n >= 51 && n <= 53) return 'AP';
    if (n >= 56 && n <= 59) return 'KA';
    if (p3 === '605') return 'PY';
    if (n >= 60 && n <= 66) return 'TN';
    if (p3 === '682') return 'LD';
    if (n >= 67 && n <= 69) return 'KL';
    if (p3 === '737') return 'SK';
    if (p3 === '744') return 'AN';
    if (n >= 70 && n <= 74) return 'WB';
    if (n >= 75 && n <= 77) return 'OR';
    if (p2 === '78') return 'AS';
    if (p3 === '791' || p3 === '792') return 'AR';
    if (p3 === '795') return 'MN';
    if (p3 === '796') return 'MZ';
    if (p3 === '797' || p3 === '798') return 'NL';
    if (p3 === '799') return 'TR';
    if (p2 === '79') return 'ML';
    if (p3 === '834' || p3 === '835' || p3 === '826' || p3 === '827' || p3 === '828' || p3 === '831') return 'JH';
    if (n >= 80 && n <= 85) return 'BR';
    return '';
  }

  function extractImageCountAndVideo(asin = '') {
    let scriptCount = 0;
    let scriptHasVideo = false;
    const scripts = document.querySelectorAll('script');
    for (const s of scripts) {
      const txt = s.textContent || '';
      if (!txt.includes('colorImages') && !txt.includes('ImageBlockATF') && !txt.includes('mediaAsin')) continue;

      // Strict video check: only count when ImageBlockATF belongs to THIS ASIN and explicitly declares >0 product videos
      if (txt.includes('ImageBlockATF') && (!asin || txt.includes(asin))) {
        const vcMatch = txt.match(/['"]videoCount['"]\s*:\s*(\d+)/);
        if (vcMatch && Number(vcMatch[1]) > 0) scriptHasVideo = true;
      }

      // Parse strictly within the matching 'initial': [...] array (supports single & double quotes)
      const initMatch = txt.match(/['"]initial['"]\s*:\s*\[/);
      if (initMatch && initMatch.index >= 0) {
        const start = initMatch.index + initMatch[0].length - 1;
        let depth = 0;
        let end = txt.length;
        for (let i = start; i < txt.length; i++) {
          if (txt[i] === '[') depth++;
          else if (txt[i] === ']') {
            depth--;
            if (depth === 0) { end = i + 1; break; }
          }
        }
        const arrSlice = txt.slice(start, end);
        const ids = new Set();
        const urlRx = /['"](?:hiRes|large|mainUrl)['"]\s*:\s*['"](https?:\/\/[^'"]+)['"]/g;
        let m;
        while ((m = urlRx.exec(arrSlice)) !== null) {
          const u = m[1];
          if (/transparent-pixel|grey-pixel|play-button|video|sprite/i.test(u)) continue;
          const id = (u.match(/\/I\/([A-Za-z0-9+_-]+)\./) || [])[1] || u;
          ids.add(id);
        }
        if (ids.size > scriptCount) scriptCount = ids.size;
      }
    }

    // Lightbox gallery (#ivThumbs) sometimes holds all 8 even when #altImages shows 6 + overlay
    const ivThumbs = document.querySelectorAll('#ivThumbs .ivThumb, #ivThumbs div[id^="ivImage_"]');
    const ivCount = ivThumbs.length;

    // #altImages unique thumbnails (supports src OR data-src, skips video & 360 badges)
    const thumbs = Array.from(document.querySelectorAll('#altImages li.imageThumbnail img, #altImages li.item img'));
    const uniq = new Set();
    for (const img of thumbs) {
      if (img.closest('.videoThumbnail, .videoCount, .a-360, .view360, .overlayRestOfImages, .textMoreImages')) continue;
      const src = (img.getAttribute('data-old-hires') || img.getAttribute('data-src') || img.getAttribute('src') || '').trim();
      if (!src || /transparent-pixel|grey-pixel|play-button|video|360/i.test(src)) continue;
      const id = (src.match(/\/I\/([A-Za-z0-9+_-]+)\./) || [])[1] || src;
      uniq.add(id);
    }

    // Check "+2" OR "2+" overlay badge on the last thumbnail (e.g., "2+ images" or "+2")
    let plusExtra = 0;
    const overlayEl = document.querySelector('#altImages .textMoreImages, #altImages .a-overlay-text, #altImages .overlayRestOfImages');
    const overlayTxt = cleanNodeText(overlayEl);
    const pm = overlayTxt.match(/\+\s*(\d+)|(\d+)\s*\+/);
    if (pm) plusExtra = Number(pm[1] || pm[2]) || 0;

    // Note: if Amazon shows 6 thumbnails where the 6th carries "+2", real total = 6 + 2 = 8
    const domCount = uniq.size + (plusExtra > 0 ? plusExtra : 0);
    const imageCount = Math.max(scriptCount, ivCount, domCount);

    // Strict visible video detection (ignores hidden Amazon templates & "0 VIDEOS" placeholders)
    const visibleVideoThumbs = Array.from(document.querySelectorAll('#altImages li.videoThumbnail')).filter(li => {
      if (li.classList.contains('a-hidden')) return false;
      const st = window.getComputedStyle(li);
      if (st.display === 'none' || st.visibility === 'hidden') return false;
      return !!li.querySelector('img');
    });

    const videoCountEl = document.querySelector('#altImages .videoCount');
    let parsedVideoBadge = 0;
    if (videoCountEl && !videoCountEl.closest('.a-hidden')) {
      const vcSt = window.getComputedStyle(videoCountEl);
      if (vcSt.display !== 'none' && vcSt.visibility !== 'hidden') {
        const vm = cleanNodeText(videoCountEl).match(/(\d+)/);
        if (vm) parsedVideoBadge = Number(vm[1]) || 0;
      }
    }

    const hasVideo = visibleVideoThumbs.length > 0 || parsedVideoBadge > 0 || scriptHasVideo;

    return { imageCount, hasVideo };
  }

  function extractAPlusAndBrandInfo() {
    // Exclude Brand Story container when counting A+ content images/modules
    const aplusRoots = Array.from(
      document.querySelectorAll('#aplus, #aplus3p_feature_div, #dpx-aplus-product-description_feature_div, #aplus_feature_div')
    ).filter(el => !el.closest('#aplusBrandStory_feature_div'));

    const aplusImgSet = new Set();
    const aplusModules = new Set();
    for (const root of aplusRoots) {
      root.querySelectorAll('.aplus-module, .aplus-v2 .celwidget').forEach(m => {
        if (!m.closest('#aplusBrandStory_feature_div')) aplusModules.add(m);
      });
      root.querySelectorAll('img').forEach(img => {
        if (img.closest('#aplusBrandStory_feature_div')) return;
        const src = (img.getAttribute('data-src') || img.getAttribute('src') || '').trim();
        if (!/^https?:\/\//i.test(src)) return;
        if (/transparent-pixel|grey-pixel|spinner|sprite|badge|icon|1x1/i.test(src)) return;
        const wAttr = Number(img.getAttribute('width') || 0);
        const hAttr = Number(img.getAttribute('height') || 0);
        if ((wAttr > 0 && wAttr < 60) || (hAttr > 0 && hAttr < 60)) return;
        const id = (src.match(/\/I\/([A-Za-z0-9+_-]+)\./) || [])[1] || src;
        aplusImgSet.add(id);
      });
    }

    const aPlusImageCount = aplusImgSet.size;
    const aPlusModuleCount = aplusModules.size;
    const hasAPlus = aPlusImageCount > 0 || aPlusModuleCount > 0 || !!document.querySelector('#aplus .aplus-v2, #aplus3p_feature_div .aplus-v2');

    // Brand Story (separate #aplusBrandStory_feature_div section)
    const bsRoot = document.querySelector('#aplusBrandStory_feature_div');
    let hasBrandStory = false;
    let brandStoryCardCount = 0;
    if (bsRoot) {
      const bsImgs = new Set();
      bsRoot.querySelectorAll('img').forEach(img => {
        const src = (img.getAttribute('data-src') || img.getAttribute('src') || '').trim();
        if (/^https?:\/\//i.test(src) && !/transparent-pixel|grey-pixel|spinner/i.test(src)) {
          const id = (src.match(/\/I\/([A-Za-z0-9+_-]+)\./) || [])[1] || src;
          bsImgs.add(id);
        }
      });
      const bsCards = bsRoot.querySelectorAll('.apm-brand-story-card, .aplus-brand-story-card, .brand-story-card, li.a-carousel-card').length;
      brandStoryCardCount = bsCards;
      hasBrandStory = bsImgs.size > 0 || bsCards > 0 || cleanNodeText(bsRoot).length > 25;
    }

    // Brand Store (byline link points to /stores/...)
    const bylineLink = document.querySelector('#bylineInfo');
    const bylineHref = bylineLink?.getAttribute('href') || '';
    const hasBrandStore = /\/stores\//i.test(bylineHref);
    const brandStoreUrl = hasBrandStore
      ? (bylineHref.startsWith('http') ? bylineHref : `${window.location.origin}${bylineHref}`)
      : '';

    return { hasAPlus, aPlusImageCount, aPlusModuleCount, hasBrandStory, brandStoryCardCount, hasBrandStore, brandStoreUrl };
  }

  function extractVariationCount() {
    // Only inspect visible twister swatch groups inside the main product form (no hidden/buffer duplicates)
    const twister = document.querySelector('#twister_feature_div, #twister-plus-inline-twister, #twister');
    if (!twister) return 1;

    const isVisibleLi = li => {
      if (!li || li.classList.contains('a-hidden') || li.classList.contains('swatchArrow') || li.classList.contains('dimension-value-hidden')) return false;
      if (li.getAttribute('aria-hidden') === 'true') return false;
      const st = window.getComputedStyle(li);
      if (st.display === 'none' || st.visibility === 'hidden') return false;
      return true;
    };

    // 1. Best accuracy: unique valid 10-char ASINs on visible swatch items
    const asinSet = new Set();
    const candidates = twister.querySelectorAll('li[data-asin], li[data-csa-c-item-id], li[data-defaultasin]');
    for (const li of candidates) {
      if (!isVisibleLi(li)) continue;
      const val = (li.getAttribute('data-asin') || li.getAttribute('data-csa-c-item-id') || li.getAttribute('data-defaultasin') || '').trim().toUpperCase();
      if (/^[A-Z0-9]{10}$/.test(val)) asinSet.add(val);
    }
    if (asinSet.size >= 1) return asinSet.size;

    // 2. Fallback: count visible swatch buttons inside the largest single variation row (size/color/style)
    const rowSelectors = [
      '#inline-twister-row-size_name ul > li',
      '#inline-twister-row-color_name ul > li',
      '#inline-twister-row-style_name ul > li',
      '#variation_size_name ul > li',
      '#variation_color_name ul > li',
      '#variation_style_name ul > li',
    ];
    let best = 0;
    for (const sel of rowSelectors) {
      const vis = Array.from(twister.querySelectorAll(sel)).filter(isVisibleLi);
      if (vis.length > best) best = vis.length;
    }
    return best > 0 ? best : 1;
  }


  function scrapeProduct() {
    const asin = extractAsin();
    if (!asin) return null;

    const title = (document.querySelector('#productTitle')?.textContent || '').trim();
    const brandRaw = (document.querySelector('#bylineInfo')?.textContent || '').trim();
    const brandName = brandRaw
      .replace(/^Visit the\s+/i, '')
      .replace(/\s+Store$/i, '')
      .replace(/^Brand:\s*/i, '')
      .trim() || 'Unknown Brand';

    const availInfo = extractAvailabilityAndBuyBox();
    const { sellingPrice, mrp, discountPct } = extractPriceAndMrp(availInfo.isOutOfStock);

    const ratingTitle = document.querySelector('#acrPopover')?.getAttribute('title') || '';
    const rMatch = ratingTitle.match(/([\d.]+)\s*out of\s*5/i);
    const rating = rMatch ? Number(rMatch[1]) : 0;

    const reviewText = document.querySelector('#acrCustomerReviewText')?.textContent || '';
    const reviewCount = Math.round(parseNumber(reviewText));

    const boughtBadgeEl = document.querySelector('#social-proofing-faceout-title-tk_bought span, [id*="social-proofing"] span');
    const boughtText = (boughtBadgeEl?.textContent || '').replace(/\s+/g, ' ').trim();

    const bsRoot = document.querySelector('#zeitgeistBadge_feature_div, [id*="zeitgeistBadge"]');
    const bsBadgeEl = bsRoot?.querySelector('.p13n-best-seller-badge, a.badge-link, span.a-badge-text, span.badge-label') ||
      document.querySelector('#centerCol .p13n-best-seller-badge, a.badge-link[href*="/gp/bestsellers/"]');
    const bsFullText = cleanNodeText(bsRoot || bsBadgeEl).replace(/\s+/g, ' ').trim();
    let bestSellerBadge = '';
    if (/#?\s*\d*\s*Best\s*Seller/i.test(bsFullText)) {
      const m = bsFullText.match(/(#?\d+\s*Best\s*Seller(?:\s+in\s+[A-Za-z0-9 &,'\-/]{2,45})?|Best\s*Seller(?:\s+in\s+[A-Za-z0-9 &,'\-/]{2,45})?)/i);
      bestSellerBadge = (m ? m[1] : bsFullText).replace(/^Best/i, '#1 Best').trim().slice(0, 80);
    } else if (bsBadgeEl) {
      const rawBs = cleanNodeText(bsBadgeEl);
      if (/Best\s*Seller/i.test(rawBs)) bestSellerBadge = rawBs.slice(0, 80);
    }
    const isBestSeller = Boolean(bestSellerBadge);

    const bullets = Array.from(document.querySelectorAll('#feature-bullets ul li span.a-list-item'))
      .map(el => el.textContent.trim())
      .filter(t => t && !/Make sure this fits/i.test(t))
      .slice(0, 8);

    const { imageCount, hasVideo } = extractImageCountAndVideo(asin);
    const aplusInfo = extractAPlusAndBrandInfo();
    const { hasAPlus, aPlusImageCount, aPlusModuleCount, hasBrandStory, brandStoryCardCount, hasBrandStore, brandStoreUrl } = aplusInfo;
    const description = cleanNodeText(document.querySelector('#productDescription'));

    const bsrEntries = extractBsrEntries();
    const variations = extractVariationCount();

    const soldByRaw = extractSoldBy();
    const soldBy = availInfo.isOutOfStock
      ? 'No Buy Box (Out of Stock)'
      : (!availInfo.hasBuyBox && soldByRaw === 'Not shown' ? 'No Buy Box' : soldByRaw);

    const otherOffersText = cleanNodeText(document.querySelector('#olpLinkWidget_feature_div, .olp-text-box, #mbc, #all-offers-display-scroller'));
    const offersMatch = otherOffersText.match(/(\d+)\s+offer|\((\d+)\)\s+from|(\d+)\s+sellers?/i);
    const sellerCount = offersMatch ? Number(offersMatch[1] || offersMatch[2] || offersMatch[3]) : (availInfo.hasBuyBox ? 1 : 0);

    const fulfillBox =
      document.querySelector('#fulfillerInfoFeature_feature_div, #tabular-buybox, #merchant-info');
    const fulfillBoxText = cleanNodeText(fulfillBox || document.querySelector('#desktop_buybox, #buybox'));
    const shipsFromMatch = fulfillBoxText.match(/Ships\s*from\s*:?\s*([A-Za-z0-9.&'’\-\s]{2,50}?)(?=\s+Sold\s*by|\s+Payment|\s+Returns|\s*$)/i);
    const shipsFromName = (shipsFromMatch?.[1] || '').trim();
    const shipsFromAmazon = /^Amazon(?:\.in)?$/i.test(shipsFromName) || /\bShips\s*from\s*:?\s*Amazon\b/i.test(fulfillBoxText);
    const hasFbaBadge = !!document.querySelector(
      '#centerCol #fbaIcon, #desktop_buybox #fbaIcon, #buybox #fbaIcon, #centerCol i[aria-label*="Amazon Fulfilled"], #desktop_buybox i[aria-label*="Amazon Fulfilled"], #shippingMessageInsideBuyBox_feature_div .a-icon-fba, #ourprice_shippingmessage .a-icon-fba'
    );
    const hasFulfilledByAmazonText = /\bFulfilled by Amazon\b/i.test(fulfillBoxText);
    const hasShipsFromNonAmazon = !!shipsFromName && !/^Amazon(?:\.in)?$/i.test(shipsFromName);
    const isFba = (shipsFromAmazon || hasFulfilledByAmazonText || hasFbaBadge) && !hasShipsFromNonAmazon;
    const { stockText, isOutOfStock, hasBuyBox, stockStatus } = availInfo;

    const deliveryRaw = cleanNodeText(
      document.querySelector('#mir-layout-DELIVERY_BLOCK-slot-PRIMARY_DELIVERY_MESSAGE_LARGE') ||
      document.querySelector('#deliveryBlockMessage')
    ).replace(/\bDetails\b.*$/i, '').trim();
    const delivery = parseDeliveryDate(deliveryRaw);

    const locationLabel = cleanNodeText(
      document.querySelector('#contextualIngressPtLabel_deliveryShortLine')
    ).replace(/^Deliver to\s*/i, '') || 'Not set';
    const pinMatch = locationLabel.match(/\b(\d{6})\b/);
    const pincode = pinMatch ? pinMatch[1] : '';

    const keywordRows = extractKeywordRows(title, bullets, description);
    const breadcrumbText = cleanNodeText(document.querySelector('#wayfinding-breadcrumbs_feature_div, #wayfinding-breadcrumbs_container'));
    const adsContext = scrapeAdsContext(asin);
    const reviews = scrapeReviews();
    const imageUrl = extractMainImage();

    return {
      asin,
      title,
      imageUrl,
      brandName,
      breadcrumbText,
      sellingPrice,
      mrp,
      discountPct,
      rating,
      reviewCount,
      boughtText,
      bullets,
      imageCount,
      hasVideo,
      hasAPlus,
      aPlusImageCount,
      aPlusModuleCount,
      hasBrandStory,
      brandStoryCardCount,
      hasBrandStore,
      brandStoreUrl,
      description,
      bsrEntries,
      bsr: bsrEntries[0]?.rank || 0,
      isBestSeller: isBestSeller || bsrEntries[0]?.rank === 1 || bsrEntries[1]?.rank === 1,
      bestSellerBadge: bestSellerBadge || (bsrEntries[0]?.rank === 1 ? `#1 Best Seller${bsrEntries[0]?.category ? ` in ${bsrEntries[0].category}` : ''}` : (bsrEntries[1]?.rank === 1 ? `#1 Best Seller${bsrEntries[1]?.category ? ` in ${bsrEntries[1].category}` : ''}` : '')),
      variations,
      soldBy,
      sellerCount,
      fulfillment: isFba ? 'FBA' : 'Easy Ship',
      stockText,
      isOutOfStock,
      hasBuyBox,
      stockStatus,
      deliveryRaw: deliveryRaw || 'Not shown on page',
      delivery,
      locationLabel,
      pincode,
      keywordRows,
      keywords: keywordRows.slice(0, 20).map(k => k.term),
      adsContext,
      reviews,
      scannedAt: new Date().toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }),
    };
  }

  function scrapeAdsContext(ownAsin) {
    const sponsoredBoxes = document.querySelectorAll('#sp_detail, #sp_detail2, #sp_detail_thematic, [id*="sp_detail"], [data-a-carousel-options*="sp_"]');
    const seen = new Set([ownAsin]);
    const competitors = [];

    const candidateRoots = [
      ...Array.from(sponsoredBoxes),
      ...Array.from(document.querySelectorAll('#similarities_feature_div, #HLCXComparisonWidget_feature_div, #comparison_feature_div')),
    ];

    for (const root of candidateRoots) {
      const isSp = /sp_detail|sponsored/i.test(`${root.id || ''} ${root.className || ''}`);
      root.querySelectorAll('[data-asin], li.a-carousel-card a[href*="/dp/"]').forEach(node => {
        if (competitors.length >= 10) return;
        const href = node.getAttribute?.('href') || '';
        const rawAsin = (node.getAttribute?.('data-asin') || (href.match(/\/dp\/([A-Z0-9]{10})/i)?.[1] || '')).trim().toUpperCase();
        if (!/^[A-Z0-9]{10}$/.test(rawAsin) || seen.has(rawAsin)) return;
        seen.add(rawAsin);
        const card = node.closest('li.a-carousel-card, [data-asin], td, .a-box') || node;
        const txt = cleanNodeText(card);
        const priceM = txt.match(/₹\s*([\d,]+(?:\.\d{1,2})?)/);
        const rateM = txt.match(/([1-5](?:\.\d)?)\s*(?:out of 5|★)/i);
        const titleEl = card.querySelector('.sponsored-products-truncator-truncated, .a-truncate-full, [title], a span');
        const cTitle = cleanNodeText(titleEl).slice(0, 72) || `Competitor ${rawAsin}`;
        competitors.push({
          asin: rawAsin,
          title: cTitle,
          price: priceM ? Math.round(parseNumber(priceM[1])) : 0,
          rating: rateM ? Number(rateM[1]) : 0,
          sponsored: isSp || /sponsored/i.test(txt),
        });
      });
    }

    const spBoxes = document.querySelectorAll('#sp_detail, #sp_detail2, #sp_detail_thematic, [id*="sp_detail"]');
    const spAdBadgeCount = spBoxes.length;
    const sbDetected = document.querySelectorAll('[data-cel-widget*="sb_"], [id*="ape_Detail_hero-quick-promo"], .sb-desktop-grid, a[href*="/stores/"][data-csa-c-slot-id]').length > 0;
    const sbvDetected = document.querySelectorAll('[data-component-type="sbv-video-single-product"], [id*="spv_"], #sp_detail [data-video-url], .sponsored-video-container').length > 0;
    const sdDetected = document.querySelectorAll('[id*="ape_Detail"], [data-ad-placement], [data-cel-widget*="sd_"], #HLCXComparisonWidget_feature_div').length > 0;
    const detectedAdTypes = [];
    if (spAdBadgeCount > 0 || competitors.some(c => c.sponsored)) detectedAdTypes.push('SP');
    if (sbDetected) detectedAdTypes.push('SB');
    if (sbvDetected) detectedAdTypes.push('SBV');
    if (sdDetected) detectedAdTypes.push('SD');

    return {
      competitors,
      sponsoredWidgets: spAdBadgeCount,
      detectedAdTypes: detectedAdTypes.length ? detectedAdTypes : ['SP'],
      spDetected: spAdBadgeCount > 0,
      sbDetected,
      sbvDetected,
      sdDetected,
      placement: 'Product Detail Page',
      competitionLevel: spAdBadgeCount >= 2 || competitors.filter(c => c.sponsored).length >= 5
        ? 'High'
        : spAdBadgeCount === 1 || competitors.length >= 3
          ? 'Moderate'
          : 'Low',
    };
  }

  const CATEGORY_AD_BENCHMARKS = {
    auto: { label: 'Auto (Detected Category + Price)', cpcMult: 1.0, budgetDefault: 200 },
    heaters: { label: 'Heaters & Winter Appliances (₹4.1–₹6.8 CPC)', cpcMult: 0.96, baseCpc: 5.4, budgetDefault: 150 },
    home_kitchen: { label: 'Home & Kitchen Appliances (₹4.5–₹8.5 CPC)', cpcMult: 1.05, baseCpc: 6.0, budgetDefault: 200 },
    kitchen_tools: { label: 'Kitchen Tools & Storage (₹3.5–₹6.5 CPC)', cpcMult: 0.88, baseCpc: 4.8, budgetDefault: 150 },
    electronics: { label: 'Electronics & Tech (₹6.5–₹14.0 CPC)', cpcMult: 1.45, baseCpc: 8.8, budgetDefault: 300 },
    beauty: { label: 'Beauty & Personal Care (₹7.5–₹16.0 CPC)', cpcMult: 1.65, baseCpc: 10.2, budgetDefault: 350 },
    fashion: { label: 'Fashion, Bags & Footwear (₹4.0–₹9.0 CPC)', cpcMult: 1.02, baseCpc: 5.8, budgetDefault: 200 },
  };

  function inferCategoryPreset(title = '', breadcrumbText = '') {
    const hay = `${title} ${breadcrumbText}`.toLowerCase();
    if (/heater|geyser|blower|warmer|kettle/i.test(hay)) return 'heaters';
    if (/headphone|earbud|speaker|mouse|keyboard|charger|cable|camera|smartwatch|laptop|electronics/i.test(hay)) return 'electronics';
    if (/serum|cream|shampoo|lipstick|face wash|perfume|supplement|beauty|skin/i.test(hay)) return 'beauty';
    if (/kurta|shirt|shoe|sneaker|bag|backpack|watch|apparel|fashion/i.test(hay)) return 'fashion';
    if (/container|jar|bottle|organizer|chopper|spoon|pan|cookware/i.test(hay)) return 'kitchen_tools';
    return 'home_kitchen';
  }

  function computeMarketCpc({ sp, competitionLevel = 'Moderate', isTopSlot = false, modeMult = 1.0, maxBreakEvenCpc = 15, goal = 'balanced', catPreset = 'auto', title = '', breadcrumb = '' }) {
    const presetKey = catPreset && catPreset !== 'auto' ? catPreset : inferCategoryPreset(title, breadcrumb);
    const preset = CATEGORY_AD_BENCHMARKS[presetKey] || CATEGORY_AD_BENCHMARKS.home_kitchen;
    // Realistic Amazon.in Seller Central India CPC curve calibrated to category & selling price tier
    const tierBase = sp <= 450 ? 3.8 : sp <= 1000 ? 4.5 : sp <= 1900 ? 5.2 : sp <= 3200 ? 6.0 : sp <= 6000 ? 7.4 : 9.2;
    const blendedBase = preset.baseCpc ? (tierBase * 0.55 + preset.baseCpc * 0.45) : (tierBase * (preset.cpcMult || 1));
    const compMult = competitionLevel === 'High' ? 1.12 : competitionLevel === 'Low' ? 0.88 : 1.0;
    const slotMult = isTopSlot ? 1.10 : 1.0;
    const rawMarket = +(blendedBase * compMult * slotMult * modeMult).toFixed(2);
    const ceiling = goal === 'launch' ? maxBreakEvenCpc * 1.05 : maxBreakEvenCpc * 0.85;
    return Math.max(2.0, +Math.min(Math.max(3.5, ceiling), rawMarket).toFixed(2));
  }

  function computeAdsAnalysis(p, lqi, profState, aState) {
    const sp = Number(p.sellingPrice) || 500;
    const prof = calcProfit({ price: sp, ...profState, adPct: 0 });
    const breakEvenAcos = Math.max(5, Number(prof.acos) || 22);
    const targetAcos = Math.max(4, Math.min(80, Number(aState.targetAcos) || 18));
    const cvr = Math.max(2, Math.min(35, Number(aState.cvrPct) || 10));
    const goal = aState.goal || 'balanced';
    const catPreset = aState.catPreset || 'auto';
    const modeMult = goal === 'launch' ? 1.22 : goal === 'profit' ? 0.82 : 1.0;

    // Max Break-Even CPC (strict math from Selling Price, Profit Margin & CVR)
    const maxBreakEvenCpc = Math.max(2, +(sp * (breakEvenAcos / 100) * (cvr / 100)).toFixed(2));
    // Realistic Amazon.in India Market Bid benchmark (calibrated to ₹4-₹14 Seller Central CPCs by category)
    const marketBid = computeMarketCpc({
      sp,
      competitionLevel: p.adsContext?.competitionLevel || 'Moderate',
      isTopSlot: false,
      modeMult,
      maxBreakEvenCpc,
      goal,
      catPreset,
      title: p.title || '',
      breadcrumb: p.breadcrumbText || '',
    });
    const acosCap = Math.max(2.5, +(sp * (targetAcos / 100) * (cvr / 100) * modeMult).toFixed(2));
    const baseBid = +Math.min(marketBid, Math.max(3.0, acosCap)).toFixed(2);

    // Suggested daily budget aligned with Amazon.in Seller Central starter/scale campaigns (₹100 - ₹450/day)
    const bsr = Number(p.bsr) || 0;
    const effectiveCat = catPreset !== 'auto' ? catPreset : inferCategoryPreset(p.title || '', p.breadcrumbText || '');
    const catBudget = CATEGORY_AD_BENCHMARKS[effectiveCat]?.budgetDefault || 200;
    const velBoost = bsr > 0 && bsr <= 500 ? 150 : bsr > 0 && bsr <= 3000 ? 50 : 0;
    const totalDailyBudget = Math.max(100, Math.round(((catBudget + velBoost) * modeMult) / 50) * 50);

    const exactBudget = Math.round(totalDailyBudget * 0.45);
    const phraseBudget = Math.round(totalDailyBudget * 0.35);
    const autoPatBudget = Math.max(100, totalDailyBudget - exactBudget - phraseBudget);

    const detectedTypes = Array.isArray(p.adsContext?.detectedAdTypes) && p.adsContext.detectedAdTypes.length
      ? p.adsContext.detectedAdTypes
      : ['SP'];

    const adFormats = [
      {
        code: 'SP',
        name: 'Sponsored Products (SP)',
        status: detectedTypes.includes('SP') ? 'Active on Page' : 'Core Campaign',
        detected: detectedTypes.includes('SP'),
        sharePct: 55,
        budget: Math.round(totalDailyBudget * 0.55),
        bidRange: `₹${Math.max(2, +(baseBid * 0.8).toFixed(1))} – ₹${+(baseBid * 1.25).toFixed(1)}`,
        suggestedBid: +baseBid.toFixed(2),
        placement: 'Top of Search (+25%) & Product Pages',
        note: 'Exact, Phrase & Auto campaigns driving high-intent keyword & ASIN sales.',
      },
      {
        code: 'SB',
        name: 'Sponsored Brands (SB)',
        status: p.hasBrandStore ? (detectedTypes.includes('SB') ? 'Active · Store Linked' : 'Store Eligible') : (detectedTypes.includes('SB') ? 'Rivals Active' : 'Needs Brand Store'),
        detected: detectedTypes.includes('SB') || !!p.hasBrandStore,
        sharePct: 20,
        budget: Math.max(100, Math.round(totalDailyBudget * 0.20)),
        bidRange: `₹${Math.max(3, +(baseBid * 1.05).toFixed(1))} – ₹${+(baseBid * 1.55).toFixed(1)}`,
        suggestedBid: +(baseBid * 1.22).toFixed(2),
        placement: 'Top-of-Search Headline Banner',
        note: 'Top banner showcasing 3 brand ASINs + Brand Store destination.',
      },
      {
        code: 'SBV',
        name: 'Sponsored Brands Video (SBV)',
        status: p.hasVideo ? (detectedTypes.includes('SBV') ? 'Active · Video Ready' : 'Video Ready') : (detectedTypes.includes('SBV') ? 'Rivals Running Video' : 'Add Product Video'),
        detected: detectedTypes.includes('SBV') || !!p.hasVideo,
        sharePct: 15,
        budget: Math.max(100, Math.round(totalDailyBudget * 0.15)),
        bidRange: `₹${Math.max(2.5, +(baseBid * 0.9).toFixed(1))} – ₹${+(baseBid * 1.38).toFixed(1)}`,
        suggestedBid: +(baseBid * 1.12).toFixed(2),
        placement: 'Mid-Search Auto-Play Video Slot',
        note: 'High CTR video ad in search feed highlighting key product demo.',
      },
      {
        code: 'SD',
        name: 'Sponsored Display (SD)',
        status: detectedTypes.includes('SD') ? 'Active Placement' : 'Retargeting + PAT',
        detected: detectedTypes.includes('SD'),
        sharePct: 10,
        budget: Math.max(80, totalDailyBudget - Math.round(totalDailyBudget * 0.55) - Math.max(100, Math.round(totalDailyBudget * 0.20)) - Math.max(100, Math.round(totalDailyBudget * 0.15))),
        bidRange: `₹${Math.max(2, +(baseBid * 0.72).toFixed(1))} – ₹${+(baseBid * 1.08).toFixed(1)}`,
        suggestedBid: +(baseBid * 0.88).toFixed(2),
        placement: 'Product Detail Buy-Box & Views Remarketing',
        note: 'Defends own ASIN buy-box slot & retargets 30-day category shoppers.',
      },
    ];

    const seenKwTerms = new Set();
    const allSourceKw = [];
    for (const term of customKeywords) {
      const clean = String(term || '').trim().toLowerCase();
      if (!clean || seenKwTerms.has(clean)) continue;
      seenKwTerms.add(clean);
      allSourceKw.push({ term: clean, ngram: clean.split(/\s+/).length || 2, count: 2, inT: true, inB: true, inD: false, weight: 9, relevancy: 'Matched Query' });
    }
    for (const row of (p.keywordRows || [])) {
      const clean = String(row.term || '').trim().toLowerCase();
      if (!clean || seenKwTerms.has(clean)) continue;
      seenKwTerms.add(clean);
      allSourceKw.push(row);
    }

    const topKeywords = allSourceKw.slice(0, 32).map((k, idx) => {
      const matchType = k.ngram >= 2 && (k.inT || k.weight >= 7 || idx < 6)
        ? 'Exact'
        : k.ngram >= 2
          ? 'Phrase'
          : 'Broad';
      const matchFactor = matchType === 'Exact' ? 1.14 : matchType === 'Phrase' ? 0.94 : 0.76;
      const intentBoost = k.inT ? 1.08 : 0.95;
      const suggestedBid = Math.max(2, +(baseBid * matchFactor * intentBoost).toFixed(2));
      const minBid = Math.max(1.5, +(suggestedBid * 0.72).toFixed(2));
      const maxBid = +(suggestedBid * 1.32).toFixed(2);
      const priority = idx < 6 ? 'Core Winner' : idx < 16 ? 'Scale' : 'Test';
      const poolBudget = matchType === 'Exact' ? exactBudget : matchType === 'Phrase' ? phraseBudget : autoPatBudget;
      const kwDailyBudget = Math.max(60, Math.round((poolBudget / (matchType === 'Exact' ? 5 : matchType === 'Phrase' ? 6 : 8)) / 10) * 10);
      const estClicks = Math.max(3, Math.round(kwDailyBudget / Math.max(1, suggestedBid)));
      return {
        term: k.term,
        ngram: k.ngram,
        inT: k.inT,
        inB: k.inB,
        inD: k.inD,
        weight: k.weight,
        matchType,
        minBid,
        maxBid,
        suggestedBid,
        kwDailyBudget,
        estClicks,
        priority,
      };
    });

    const campaigns = [
      {
        name: 'SP · Exact Match Winners',
        share: '45% SP Budget',
        budget: exactBudget,
        bidding: lqi.score >= 8 && p.rating >= 4.0 ? 'Dynamic Bids – Up & Down (+25% Top of Search)' : 'Dynamic Bids – Down Only',
        targetCount: topKeywords.filter(k => k.matchType === 'Exact').length,
        desc: 'High-intent buying terms found directly in Title & primary Bullets for profitable ACOS.',
      },
      {
        name: 'SP · Phrase Discovery',
        share: '35% SP Budget',
        budget: phraseBudget,
        bidding: 'Dynamic Bids – Down Only',
        targetCount: topKeywords.filter(k => k.matchType === 'Phrase').length,
        desc: 'Captures long-tail buyer phrasing variations to harvest new converting exact search terms.',
      },
      {
        name: 'SP · Auto + Competitor ASIN PAT',
        share: '20% SP Budget',
        budget: autoPatBudget,
        bidding: 'Fixed / Down Only (Close + Substitutes + PAT)',
        targetCount: Math.max(4, p.adsContext?.competitors?.length || 4),
        desc: 'Targets rival listings on your page with Product Targeting + Amazon Auto discovery.',
      },
    ];

    const warnings = [];
    if (p.isOutOfStock || !p.hasBuyBox) warnings.push('Buy Box missing / Out of Stock — pause Sponsored Ads until inventory & Buy Box recover.');
    if (lqi.score < 7) warnings.push(`Listing LQI is ${lqi.score}/10 — improve images/bullets/A+ before aggressive scaling to avoid wasted clicks.`);
    if ((p.rating || 0) > 0 && p.rating < 3.8) warnings.push(`Rating (${p.rating}★) is below 3.8★ — keep bids conservative until review rating improves.`);
    if (targetAcos > breakEvenAcos) warnings.push(`Target ACoS (${targetAcos}%) exceeds your Break-Even ACoS (${breakEvenAcos}%) — lower target ACoS or raise price.`);
    if (warnings.length === 0) warnings.push('Listing health (LQI), Buy Box & margin are ready — safe to launch Exact Winners + SB/SBV + Competitor PAT.');

    const negativeStarters = ['free', 'used', 'second hand', 'refurbished', 'repair', 'spare part', 'cheap', 'fake', 'diy', 'wholesale', 'manual pdf'];

    return {
      breakEvenAcos,
      targetAcos,
      cvr,
      maxBreakEvenCpc,
      baseBid: +baseBid.toFixed(2),
      totalDailyBudget,
      detectedAdTypes: detectedTypes,
      adFormats,
      placement: p.adsContext?.placement || 'Product Detail Page',
      campaigns,
      topKeywords,
      warnings,
      negativeStarters,
      patBid: +(baseBid * 0.85).toFixed(2),
    };
  }

  function computeLqi(p) {
    const titleLen = p.title.length;
    const checks = [
      { label: 'Title', ok: titleLen >= 100 && titleLen <= 220, status: titleLen >= 100 ? 'Great' : titleLen >= 50 ? 'Average' : 'Poor', detail: `${titleLen} chars`, pts: 1.2 },
      { label: 'Images (7+)', ok: p.imageCount >= 7, status: p.imageCount >= 7 ? 'Great' : p.imageCount >= 5 ? 'Average' : 'Poor', detail: `${p.imageCount} uploaded`, pts: 1.3 },
      { label: 'A+ Content', ok: p.hasAPlus, status: p.hasAPlus ? 'Great' : 'Missing', detail: p.hasAPlus ? `${p.aPlusImageCount || 0} A+ imgs` : 'Not uploaded', pts: 1.3 },
      { label: 'Bullet Points', ok: p.bullets.length >= 5, status: p.bullets.length >= 5 ? 'Great' : p.bullets.length >= 3 ? 'Average' : 'Poor', detail: `${p.bullets.length} bullets`, pts: 1.2 },
      { label: 'Ratings', ok: p.rating >= 4.0, status: p.rating >= 4.0 ? 'Great' : p.rating >= 3.5 ? 'Average' : 'Poor', detail: `${p.rating || 0} ★`, pts: 1.0 },
      { label: 'Reviews', ok: p.reviewCount >= 200, status: p.reviewCount >= 200 ? 'Great' : p.reviewCount >= 25 ? 'Average' : 'Poor', detail: `${p.reviewCount.toLocaleString('en-IN')} reviews`, pts: 1.0 },
      { label: 'Videos', ok: p.hasVideo, status: p.hasVideo ? 'Great' : 'Missing', detail: p.hasVideo ? 'Present' : 'No video', pts: 1.0 },
      { label: 'Brand Store', ok: p.hasBrandStore, status: p.hasBrandStore ? 'Great' : 'Missing', detail: p.hasBrandStore ? 'Active' : 'Not linked', pts: 1.0 },
      { label: 'Brand Story', ok: p.hasBrandStory, status: p.hasBrandStory ? 'Great' : 'Missing', detail: p.hasBrandStory ? `Uploaded (${p.brandStoryCardCount || 1} cards)` : 'Not uploaded', pts: 1.0 },
    ];
    const score = +(checks.reduce((s, c) => {
      if (c.status === 'Great') return s + c.pts;
      if (c.status === 'Average') return s + c.pts * 0.6;
      return s + c.pts * 0.2;
    }, 0)).toFixed(1);
    const tier = score >= 8 ? { label: 'High', cls: 'high', color: '#16a34a' } : score >= 5.5 ? { label: 'Medium', cls: 'med', color: '#d97706' } : { label: 'Low', cls: 'low', color: '#dc2626' };
    return { score, tier, checks };
  }

  function calcProfit({ price, cogs, refPct, ship, gstPct, misc, adPct = 5, zeroRefUnder1k = true }) {
    const effRef = zeroRefUnder1k && price > 0 && price <= 1000 ? 0 : refPct;
    const refFee = +(price * (effRef / 100)).toFixed(2);
    const amazonFees = +(refFee + ship + misc).toFixed(2);
    const feeGst = +(amazonFees * 0.18).toFixed(2);
    const totalFee = +(amazonFees + feeGst).toFixed(2);
    const settlement = +(price - totalFee).toFixed(2);
    const adFee = +(price * (adPct / 100)).toFixed(2);
    const netSettlement = +(settlement - adFee).toFixed(2);
    const gstAmt = gstPct > 0 ? +(price - price / (1 + gstPct / 100)).toFixed(2) : 0;
    const net = +(netSettlement - cogs - gstAmt).toFixed(2);
    const margin = price > 0 ? +((net / price) * 100).toFixed(1) : 0;
    const roi = cogs > 0 ? +((net / cogs) * 100).toFixed(1) : 0;
    const acos = price > 0 ? +(((settlement - cogs - gstAmt) / price) * 100).toFixed(1) : 0;
    return { effRef, refFee, amazonFees, feeGst, totalFee, settlement, adFee, netSettlement, gstAmt, net, margin, roi, acos: acos > 0 ? acos : 0 };
  }

  function downloadCsv(filename, headers, rows) {
    const cell = v => {
      const s = String(v ?? '');
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const csv = [headers.map(cell).join(','), ...rows.map(r => r.map(cell).join(','))].join('\r\n');
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  async function saveToEezylifeHub(product, extra, statusCb) {
    const { eezyToken } = await chrome.storage.local.get(['eezyToken']);
    if (!eezyToken) {
      statusCb('Click the Eezylife icon in Chrome toolbar to sign in first.', true);
      return;
    }
    statusCb('Saving to Eezylife Atlas DB…', false);
    try {
      const asinScans = (pincodeScansMap && pincodeScansMap[product.asin]) || {};
      const liveStateCode = pincodeToStateCode(product.pincode);
      const mergedScans = { ...asinScans };
      if (liveStateCode && product.pincode) {
        mergedScans[liveStateCode] = {
          pin: product.pincode,
          etaLabel: product.delivery?.label || 'Not listed',
          days: product.delivery?.days ?? null,
          deliveryRaw: product.deliveryRaw || '',
          stockText: product.stockText || '',
          soldBy: product.soldBy || '',
          price: product.sellingPrice || 0,
          checkedAt: product.scannedAt || '',
        };
      }
      const deliveryTimelines = Object.entries(mergedScans).map(([code, sc]) => ({
        stateCode: code,
        stateName: INDIA_STATE_META[code]?.name || code,
        capital: INDIA_STATE_META[code]?.capital || '',
        pin: sc.pin || INDIA_STATE_META[code]?.pin || '',
        etaLabel: sc.etaLabel || '',
        days: sc.days ?? null,
        stockText: sc.stockText || '',
        soldBy: sc.soldBy || '',
        price: Math.round(sc.price || 0),
        checkedAt: sc.checkedAt || '',
      }));

      const res = await fetch(`${API_BASE}/amazon`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${eezyToken}`,
          'x-eezy-ext-version': getActiveVersion(),
          'x-eezy-ext-source': EXT_SOURCE,
        },
        body: JSON.stringify({
          brandName: (extra.brandTag || product.brandName || 'Client Brand').trim(),
          asin: product.asin,
          title: product.title,
          imageUrl: product.imageUrl || '',
          fulfillment: product.fulfillment,
          sellingPrice: Math.round(product.sellingPrice || 0),
          mrp: Math.round(product.mrp || 0),
          discountPct: Math.round(product.discountPct || 0),
          stockStatus: product.stockStatus || (product.isOutOfStock ? 'out_of_stock' : 'in_stock'),
          hasBuyBox: product.hasBuyBox !== undefined ? !!product.hasBuyBox : !product.isOutOfStock,
          stockText: product.stockText || '',
          soldBy: product.soldBy || '',
          sellerCount: product.sellerCount ?? 1,
          cogs: Number(extra.cogs) || 0,
          referralPct: Number(extra.refPct) || 12,
          shippingFee: Number(extra.ship) || 65,
          gstPct: Number(extra.gstPct) || 18,
          miscFee: Number(extra.misc) || 20,
          bsr: product.bsr || 0,
          bsrCategory: product.bsrEntries?.[0]?.category || '',
          bsrSubRank: product.bsrEntries?.[1]?.rank || 0,
          bsrSubCategory: product.bsrEntries?.[1]?.category || '',
          isBestSeller: !!product.isBestSeller,
          bestSellerBadge: product.bestSellerBadge || '',
          boughtText: product.boughtText || '',
          rating: product.rating || 0,
          reviewCount: product.reviewCount || 0,
          imageCount: product.imageCount || 0,
          hasVideo: !!product.hasVideo,
          hasAPlus: !!product.hasAPlus,
          aPlusImageCount: product.aPlusImageCount || 0,
          hasBrandStore: !!product.hasBrandStore,
          brandStoreUrl: product.brandStoreUrl || '',
          hasBrandStory: !!product.hasBrandStory,
          variations: product.variations || 1,
          etaLabel: product.delivery?.label || '',
          locationLabel: product.locationLabel || '',
          deliveryTimelines,
          bullets: (product.bullets || []).slice(0, 5),
          description: product.description || '',
          keywords: (product.keywords || []).slice(0, 30),
          adsAnalysis: extra?.adsAnalysis || (() => {
            const pLqi = computeLqi(product);
            const plan = computeAdsAnalysis(product, pLqi, extra || profitState, adsState);
            return {
              detectedAdTypes: plan.detectedAdTypes || ['SP'],
              placement: plan.placement || product.adsContext?.placement || 'Product Detail Page',
              competitionLevel: product.adsContext?.competitionLevel || 'Moderate',
              searchQuery: extra?.searchQuery || '',
              targetAcos: plan.targetAcos,
              cvrPct: plan.cvr,
              breakEvenAcos: plan.breakEvenAcos,
              maxBreakEvenCpc: plan.maxBreakEvenCpc,
              suggestedBid: plan.baseBid,
              estDailyBudget: plan.totalDailyBudget,
              adFormats: plan.adFormats,
              campaigns: plan.campaigns,
              topKeywords: plan.topKeywords.slice(0, 20),
              reverseChecks: Array.isArray(reverseAdScansMap[product.asin]) ? reverseAdScansMap[product.asin].slice(0, 12) : [],
            };
          })(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Save failed');
      sendExtensionPing(product.asin, false, true);
      const savedSp = Number(data?.sellingPrice ?? product.sellingPrice ?? 0);
      const savedMrp = Number(data?.mrp ?? product.mrp ?? 0);
      const savedEtaCnt = Array.isArray(data?.deliveryTimelines) ? data.deliveryTimelines.length : deliveryTimelines.length;
      statusCb(
        `✓ Saved ${product.asin} · SP ${savedSp ? `₹${savedSp.toLocaleString('en-IN')}` : '—'} · MRP ${savedMrp ? `₹${savedMrp.toLocaleString('en-IN')}` : 'Not on listing'} · ETA ${savedEtaCnt}/5`,
        false
      );
    } catch (err) {
      statusCb(err.message || 'Could not save ASIN.', true);
    }
  }

  let modalOpen = false;
  let activeModalTab = 'lqi';
  let currentProduct = null;
  let currentLqi = null;
  let customKeywords = [];
  let kwSearch = '';
  let profitState = { cogs: 350, refPct: 9, ship: 65, gstPct: 0, misc: 2, adPct: 5, zeroRefUnder1k: true, brandTag: '' };
  let adsState = { targetAcos: 18, cvrPct: 10, goal: 'balanced', catPreset: 'auto', matchFilter: 'all', kwSearch: '' };
  let reverseAdScansMap = {}; // { [ASIN]: [{ keyword, isSponsored, sponsoredPos, organicPos, totalSpAds, adFormats, counterAction, estBid, checkedAt }] }
  let reverseScanBusy = false;
  let reverseScanMsg = '';

  async function scanCompetitorKeywordLive(targetAsin, keyword, baseBid = 5.4) {
    const cleanTerm = String(keyword || '').trim();
    if (!cleanTerm) return null;
    try {
      const url = `${window.location.origin}/s?k=${encodeURIComponent(cleanTerm)}`;
      const res = await window.fetch(url, { credentials: 'include' });
      if (!res.ok) return null;
      const html = await res.text();
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const cards = Array.from(doc.querySelectorAll('div[data-component-type="s-search-result"][data-asin]'))
        .filter(c => /^[A-Z0-9]{10}$/i.test((c.getAttribute('data-asin') || '').trim()) && !c.closest('.a-carousel-card'));

      let spIdx = 0;
      let orgIdx = 0;
      let sponsoredPos = 0;
      let organicPos = 0;
      let totalSpAds = 0;

      for (const c of cards) {
        const cAsin = (c.getAttribute('data-asin') || '').trim().toUpperCase();
        const isSp = !!(
          c.classList.contains('AdHolder') ||
          c.querySelector('[data-component-type="sp-sponsored-result"], .puis-sponsored-label-text, a[href*="/sspa/click"]')
        );
        if (isSp) {
          totalSpAds += 1;
          spIdx += 1;
          if (cAsin === targetAsin && !sponsoredPos) sponsoredPos = spIdx;
        } else {
          orgIdx += 1;
          if (cAsin === targetAsin && !organicPos) organicPos = orgIdx;
        }
      }

      const adFormats = ['SP'];
      if (doc.querySelector('[data-component-type="s-ads-metrics"], [data-cel-widget*="TOP_BANNER"], .s-sponsored-header, [data-component-type="sb-desktop-grid"]')) adFormats.push('SB');
      if (doc.querySelector('[data-component-type="sbv-video-single-product"], .sbv-video-container')) adFormats.push('SBV');
      if (doc.querySelector('[data-cel-widget*="ape_Search"], [id*="ape_Search"]')) adFormats.push('SD');

      const recBid = +(baseBid * (sponsoredPos > 0 && sponsoredPos <= 3 ? 1.15 : totalSpAds >= 8 ? 1.08 : 0.92)).toFixed(2);
      const counterAction = sponsoredPos > 0 && sponsoredPos <= 3
        ? `Challenge Top Ad (#${sponsoredPos}): Exact Bid ₹${recBid} (+20% ToS)`
        : sponsoredPos > 0
          ? `Rival bidding (#${sponsoredPos} Ad): Outbid at Exact ₹${recBid}`
          : organicPos > 0
            ? `No Ad by Rival (Org #${organicPos}): Capture Top Ad cheaply at ₹${recBid}`
            : `Ad Opportunity: Test Phrase/Exact at ₹${recBid} (₹100/d)`;

      return {
        keyword: cleanTerm,
        isSponsored: sponsoredPos > 0,
        sponsoredPos,
        organicPos,
        totalSpAds,
        adFormats,
        estBid: recBid,
        counterAction,
        checkedAt: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      };
    } catch (_) {
      return null;
    }
  }

  async function runCompetitorReverseScan(p, extraTerms = [], force = false) {
    if (!p?.asin || reverseScanBusy) return;
    const existing = reverseAdScansMap[p.asin] || [];
    const seeds = [];
    const seen = new Set();
    const pushSeed = t => {
      const clean = String(t || '').trim().toLowerCase();
      if (!clean || clean.length < 3 || seen.has(clean)) return;
      seen.add(clean);
      seeds.push(clean);
    };
    for (const t of extraTerms) pushSeed(t);
    for (const t of customKeywords) pushSeed(t);
    const plan = computeAdsAnalysis(p, currentLqi || computeLqi(p), profitState, adsState);
    for (const k of plan.topKeywords.filter(row => row.matchType !== 'Broad' || row.ngram >= 2)) {
      pushSeed(k.term);
      if (seeds.length >= 5) break;
    }
    if (seeds.length === 0 && p.keywordRows?.[0]?.term) pushSeed(p.keywordRows[0].term);

    const toScan = force ? seeds : seeds.filter(t => !existing.some(e => e.keyword === t));
    if (toScan.length === 0) return;

    reverseScanBusy = true;
    reverseScanMsg = `Checking live Amazon.in Search Ads for ${p.asin} (${toScan.length} keywords)…`;
    if (modalOpen && activeModalTab === 'ads') renderModal();

    const merged = [...existing];
    for (let i = 0; i < toScan.length; i++) {
      reverseScanMsg = `Checking keyword ${i + 1}/${toScan.length}: "${toScan[i]}"…`;
      if (modalOpen && activeModalTab === 'ads') renderModal();
      const hit = await scanCompetitorKeywordLive(p.asin, toScan[i], plan.baseBid);
      if (hit) {
        const idx = merged.findIndex(m => m.keyword === hit.keyword);
        if (idx >= 0) merged[idx] = hit;
        else merged.unshift(hit);
      }
    }

    reverseAdScansMap[p.asin] = merged;
    reverseScanBusy = false;
    reverseScanMsg = `Live check complete: scanned ${merged.length} keywords directly on Amazon.in Search.`;
    if (modalOpen && activeModalTab === 'ads') renderModal();
  }
  let deliveryView = 'map'; // 'map' | 'table'
  let selectedStateCode = '';
  let stateOrdersMap = {}; // { [ASIN]: { [stateCode]: unitsSold } }
  let pincodeScansMap = {}; // { [ASIN]: { [stateCode]: { pin, etaLabel, days, deliveryRaw, stockText, soldBy, price, checkedAt } } }
  let pincodeBusy = false;
  let pincodeMsg = '';
  let pincodeInputVal = '';
  let selectedTopicLabel = '';
  let lastModalTab = '';

  function loadStateOrdersOnce() {
    chrome.storage.local.get(['eezyStateOrders', 'eezyPincodeScans'], ({ eezyStateOrders, eezyPincodeScans }) => {
      stateOrdersMap = (eezyStateOrders && typeof eezyStateOrders === 'object') ? eezyStateOrders : {};
      pincodeScansMap = (eezyPincodeScans && typeof eezyPincodeScans === 'object') ? eezyPincodeScans : {};
    });
  }

  function savePincodeScan(asin, stateCode, entry) {
    if (!pincodeScansMap[asin]) pincodeScansMap[asin] = {};
    const cur = pincodeScansMap[asin];
    const isUpdate = !!cur[stateCode] && cur[stateCode].pin === entry.pin;
    if (!isUpdate && Object.keys(cur).length >= 5) {
      // Rolling cap of 5: when the 6th ETA arrives, auto-reset back to the new entry
      pincodeScansMap[asin] = { [stateCode]: entry };
    } else {
      pincodeScansMap[asin][stateCode] = entry;
    }
    chrome.storage.local.set({ eezyPincodeScans: pincodeScansMap });
  }

  async function syncEtaToEezylifeHub(asin, stateCode, entry) {
    try {
      const { eezyToken } = await chrome.storage.local.get(['eezyToken']);
      if (!eezyToken) return { ok: false };
      const res = await fetch(`${API_BASE}/amazon/eta-sync`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${eezyToken}`,
          'x-eezy-ext-version': getActiveVersion(),
          'x-eezy-ext-source': EXT_SOURCE,
        },
        body: JSON.stringify({
          asin,
          entry: {
            stateCode,
            stateName: INDIA_STATE_META[stateCode]?.name || stateCode,
            capital: INDIA_STATE_META[stateCode]?.capital || '',
            pin: entry.pin || '',
            etaLabel: entry.etaLabel || '',
            days: entry.days ?? null,
            stockText: entry.stockText || '',
            soldBy: entry.soldBy || '',
            price: Math.round(entry.price || 0),
            checkedAt: entry.checkedAt || '',
          },
        }),
      });
      if (!res.ok) return { ok: false };
      return await res.json();
    } catch (_) {
      return { ok: false };
    }
  }

  let autoScanInProgress = false;
  const AUTO_SCAN_HUB_CODES = ['DL', 'MH', 'KA', 'TN', 'WB', 'TG', 'GJ', 'RJ', 'UP', 'MP', 'PB', 'BR', 'AS', 'KL'];

  async function fetchLiveEtaEntry(asin, pin, stateCode) {
    const csrf =
      document.querySelector('meta[name="anti-csrftoken-a2z"]')?.getAttribute('content') ||
      document.querySelector('#glowValidationToken')?.value ||
      '';
    const headers = { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' };
    if (csrf) headers['anti-csrftoken-a2z'] = csrf;

    const glowRes = await window.fetch('/portal-migration/hz/glow/address-change?actionSource=glow', {
      method: 'POST',
      credentials: 'include',
      headers,
      body: new URLSearchParams({
        locationType: 'LOCATION_INPUT',
        zipCode: pin,
        storeContext: 'generic',
        deviceType: 'web',
        pageType: 'Detail',
        actionSource: 'glow',
      }).toString(),
    });
    if (!glowRes.ok) throw new Error('glow_blocked');

    const dpRes = await window.fetch(`/dp/${asin}`, { credentials: 'include' });
    const html = await dpRes.text();
    if (/validateCaptcha/i.test(html)) throw new Error('captcha');

    const doc = new DOMParser().parseFromString(html, 'text/html');
    const dRaw = cleanNodeText(
      doc.querySelector('#mir-layout-DELIVERY_BLOCK-slot-PRIMARY_DELIVERY_MESSAGE_LARGE') ||
      doc.querySelector('#deliveryBlockMessage')
    ).replace(/\bDetails\b.*$/i, '').trim();
    const deliv = parseDeliveryDate(dRaw);
    const stockEl = doc.querySelector('#availability');
    const stockTxt = stockEl
      ? cleanNodeText(stockEl.querySelector('span.a-size-medium, span.a-color-success, span.a-color-price, span.a-color-state') || stockEl).replace(/\{.*$/g, '').trim().slice(0, 42)
      : 'In stock';
    const isOos = !!(doc.querySelector('#outOfStock') || /currently unavailable|out of stock/i.test(stockTxt));
    const sellerEl = doc.querySelector('#sellerProfileTriggerId, #merchantInfoFeature_feature_div .offer-display-feature-text-message');
    const soldBy = isOos ? 'No Buy Box (Out of Stock)' : (cleanNodeText(sellerEl) || currentProduct?.soldBy || 'Not shown');
    const priceOff = isOos ? null : doc.querySelector('#corePriceDisplay_desktop_feature_div .priceToPay .a-offscreen, #corePriceDisplay_desktop_feature_div .a-price:not(.a-text-price) .a-offscreen');
    const price = isOos ? 0 : (priceOff ? parseNumber(priceOff.textContent) : (currentProduct?.sellingPrice || 0));

    return {
      pin,
      etaLabel: isOos ? 'Out of Stock' : (dRaw ? deliv.label : 'Not deliverable'),
      days: isOos ? null : deliv.days,
      deliveryRaw: isOos ? 'Currently unavailable' : (dRaw || 'Delivery unavailable for this pincode'),
      stockText: stockTxt || 'Not shown',
      soldBy,
      price,
      checkedAt: new Date().toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }),
    };
  }

  async function autoScanAllLocations(asin, scanAllStates = false) {
    if (!asin || !currentProduct || autoScanInProgress || pincodeBusy) return;
    if (currentProduct.isOutOfStock) {
      pincodeMsg = 'Product is Out of Stock (No Buy Box) — delivery ETA unavailable across locations.';
      if (modalOpen && activeModalTab === 'delivery') renderModal();
      return;
    }

    const existing = pincodeScansMap[asin] || {};
    const codes = scanAllStates
      ? INDIA_STATES.map(s => s.code)
      : AUTO_SCAN_HUB_CODES;
    const pendingCodes = codes.filter(c => {
      if (c === pincodeToStateCode(currentProduct.pincode) && currentProduct.pincode) return false;
      return scanAllStates ? true : !existing[c];
    });
    if (pendingCodes.length === 0) return;

    const originalPin = currentProduct.pincode;
    autoScanInProgress = true;
    pincodeBusy = true;

    let done = 0;
    try {
      for (const code of pendingCodes) {
        if (!currentProduct || currentProduct.asin !== asin) break;
        const meta = INDIA_STATE_META[code];
        if (!meta?.pin) continue;
        done += 1;
        pincodeMsg = `Auto-scanning India ETAs (${done}/${pendingCodes.length}): ${meta.name} (${meta.pin})…`;
        if (modalOpen && activeModalTab === 'delivery') renderModal();

        try {
          const entry = await fetchLiveEtaEntry(asin, meta.pin, code);
          savePincodeScan(asin, code, entry);
        } catch (err) {
          if (err?.message === 'glow_blocked' || err?.message === 'captcha') {
            pincodeMsg = `Auto-scan paused at ${meta.name} (Amazon rate-limit/captcha). Use "Check Live ETA" for specific pincodes.`;
            break;
          }
        }
        await new Promise(r => setTimeout(r, 120));
      }

      if (originalPin && /^[1-9]\d{5}$/.test(originalPin)) {
        try {
          const csrf =
            document.querySelector('meta[name="anti-csrftoken-a2z"]')?.getAttribute('content') ||
            document.querySelector('#glowValidationToken')?.value || '';
          const headers = { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' };
          if (csrf) headers['anti-csrftoken-a2z'] = csrf;
          await window.fetch('/portal-migration/hz/glow/address-change?actionSource=glow', {
            method: 'POST',
            credentials: 'include',
            headers,
            body: new URLSearchParams({
              locationType: 'LOCATION_INPUT',
              zipCode: originalPin,
              storeContext: 'generic',
              deviceType: 'web',
              pageType: 'Detail',
              actionSource: 'glow',
            }).toString(),
          });
        } catch (_) {}
      }
      if (!pincodeMsg.includes('paused')) {
        pincodeMsg = `✓ Live ETAs updated across ${Object.keys(pincodeScansMap[asin] || {}).length} Indian locations.`;
      }
    } finally {
      autoScanInProgress = false;
      pincodeBusy = false;
      if (modalOpen && activeModalTab === 'delivery') renderModal();
    }
  }

  async function checkLivePincodeEta(pinRaw) {
    const pin = String(pinRaw || '').replace(/\D/g, '').slice(0, 6);
    if (!/^[1-9]\d{5}$/.test(pin)) {
      pincodeMsg = 'Enter a valid 6-digit Indian pincode (e.g. 110001, 400001).';
      if (modalOpen && activeModalTab === 'delivery') renderModal();
      return;
    }
    const stateCode = pincodeToStateCode(pin);
    if (!stateCode) {
      pincodeMsg = `Could not map pincode ${pin} to an Indian state.`;
      if (modalOpen && activeModalTab === 'delivery') renderModal();
      return;
    }
    pincodeBusy = true;
    pincodeInputVal = pin;
    selectedStateCode = stateCode;
    pincodeMsg = `Checking live Amazon.in delivery ETA for ${pin} (${INDIA_STATE_META[stateCode]?.name || stateCode})…`;
    if (modalOpen && activeModalTab === 'delivery') renderModal();

    try {
      const entry = await fetchLiveEtaEntry(currentProduct.asin, pin, stateCode);
      savePincodeScan(currentProduct.asin, stateCode, entry);
      const syncRes = await syncEtaToEezylifeHub(currentProduct.asin, stateCode, entry);
      const hubNote = syncRes?.ok
        ? (syncRes.reset
          ? ` · Hub auto-reset (1/5)`
          : ` · Synced to Hub (${syncRes.count}/5)`)
        : '';
      pincodeMsg = `✓ Live ETA for ${pin} (${INDIA_STATE_META[stateCode]?.name || stateCode}): ${entry.etaLabel}${hubNote}`;
    } catch (_) {
      pincodeMsg = `Amazon requires manual confirmation for ${pin}. Click Amazon’s top-left “Deliver to” box, enter ${pin}, and refresh this page.`;
    } finally {
      pincodeBusy = false;
      if (modalOpen && activeModalTab === 'delivery') renderModal();
    }
  }

  function loadStateOrders(asin, shouldRender = false) {
    chrome.storage.local.get(['eezyStateOrders'], ({ eezyStateOrders }) => {
      stateOrdersMap = (eezyStateOrders && typeof eezyStateOrders === 'object') ? eezyStateOrders : {};
      if (shouldRender && modalOpen && activeModalTab === 'delivery') renderModal();
    });
  }

  function saveStateOrder(asin, stateCode, units) {
    const clean = Math.max(0, Math.round(Number(units) || 0));
    if (!stateOrdersMap[asin]) stateOrdersMap[asin] = {};
    if (clean > 0) stateOrdersMap[asin][stateCode] = clean;
    else delete stateOrdersMap[asin][stateCode];
    chrome.storage.local.set({ eezyStateOrders: stateOrdersMap });
  }

  function closeModal() {
    modalOpen = false;
    lastModalTab = '';
    document.getElementById('eezy-modal-backdrop')?.remove();
  }

  function openModal(tab = 'lqi') {
    if (!currentProduct) return;
    activeModalTab = tab;
    modalOpen = true;
    sendExtensionPing(currentProduct.asin, false, true);
    if (tab === 'delivery' && !selectedStateCode) {
      selectedStateCode = pincodeToStateCode(currentProduct.pincode) || 'UP';
    }
    renderModal();
    if (tab === 'delivery') {
      autoScanAllLocations(currentProduct.asin, false);
    }
    if (tab === 'ads' && !(reverseAdScansMap[currentProduct.asin]?.length)) {
      runCompetitorReverseScan(currentProduct);
    }
    if (tab === 'reviews' && currentProduct.reviews.items.length === 0) {
      fetchLiveReviewsForAsin(currentProduct.asin, false);
    }
  }

  function renderModal() {
    if (!modalOpen || !currentProduct) {
      document.getElementById('eezy-modal-backdrop')?.remove();
      return;
    }

    const p = currentProduct;
    const lqi = currentLqi;
    const allKw = [
      ...customKeywords.map(term => ({ term, ngram: term.trim().split(/\s+/).length, count: 1, inT: false, inB: false, inD: false, weight: 6, relevancy: 'Custom' })),
      ...p.keywordRows,
    ];
    const filteredKw = kwSearch.trim()
      ? allKw.filter(k => k.term.toLowerCase().includes(kwSearch.trim().toLowerCase()))
      : allKw;
    const searchTerms = buildSearchTerms250(p.keywordRows);
    const bytes = new Blob([searchTerms]).size;
    const prof = calcProfit({ price: p.sellingPrice, ...profitState });
    const adsPlan = computeAdsAnalysis(p, lqi, profitState, adsState);

    const tabTitle = activeModalTab === 'delivery' ? 'Delivery Timelines' : activeModalTab === 'keywords' ? 'Product Keyword Tracker' : activeModalTab === 'ads' ? 'Ads & PPC Bid Analysis' : activeModalTab === 'profit' ? 'FBA / Easy Ship Profit Calculator (₹)' : activeModalTab === 'reviews' ? 'Review Insights' : 'LQI Score Breakdown';

    // Reuse persistent modal shell so switching tabs is 100% flicker-free and smooth!
    let bg = document.getElementById('eezy-modal-backdrop');
    if (!bg) {
      bg = document.createElement('div');
      bg.id = 'eezy-modal-backdrop';
      bg.innerHTML = `
        <div id="eezy-modal" role="dialog" aria-modal="true">
          <div class="eezy-m-head">
            <div class="eezy-m-head-left" id="eezy-m-head-left"></div>
            <button type="button" class="eezy-m-close" id="eezy-m-close-btn">✕</button>
          </div>
          <div class="eezy-m-tabs" id="eezy-m-tabs"></div>
          <div class="eezy-m-body" id="eezy-m-body"></div>
          <div class="eezy-m-foot">
            <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
              <span class="eezy-powered">Powered by ${logoImg('eezy-logo-sm')}</span>
              <span class="eezy-ver-badge">v${getActiveVersion()}</span>
              <div id="eezy-m-status" style="font-size:12px;font-weight:600;color:#563054;">Real-time data read directly from Amazon.in.</div>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <a class="eezy-sbtn" href="https://eezylife-training-hub.vercel.app" target="_blank">Open Eezylife Dashboard ↗</a>
              <button type="button" class="eezy-sbtn primary" id="eezy-m-save-foot">Save ASIN to Hub</button>
            </div>
          </div>
        </div>
      `;
      document.body.appendChild(bg);
      bg.onmousedown = e => {
        if (e.target === bg) closeModal();
      };
      document.getElementById('eezy-m-close-btn').onclick = closeModal;
      document.getElementById('eezy-m-save-foot').onclick = () => {
        const setStatus = (txt, isErr) => {
          const el = document.getElementById('eezy-m-status');
          if (el) { el.textContent = txt; el.style.color = isErr ? '#b91c1c' : '#047857'; }
        };
        saveToEezylifeHub(currentProduct, profitState, setStatus);
      };
    }

    const headLeft = document.getElementById('eezy-m-head-left');
    if (headLeft) {
      headLeft.innerHTML = `
        ${p.imageUrl ? `<img class="eezy-m-thumb" src="${esc(p.imageUrl)}" alt="" />` : logoImg('eezy-logo-img')}
        <div style="min-width:0;">
          <h2>${tabTitle}</h2>
          <div class="eezy-m-prod-title">${esc(p.title || p.brandName)}</div>
          <div style="font-size:11px;color:#64748b;">${esc(p.brandName)} · ASIN: <strong>${p.asin}</strong> · Live scan (${p.scannedAt})</div>
        </div>
      `;
    }

    const tabsEl = document.getElementById('eezy-m-tabs');
    if (tabsEl) {
      tabsEl.innerHTML = `
        <button class="eezy-m-tab ${activeModalTab === 'lqi' ? 'active' : ''}" data-mtab="lqi">LQI Score (${lqi.score}/10)</button>
        <button class="eezy-m-tab ${activeModalTab === 'delivery' ? 'active' : ''}" data-mtab="delivery">Delivery Timelines</button>
        <button class="eezy-m-tab ${activeModalTab === 'keywords' ? 'active' : ''}" data-mtab="keywords">Keywords (${allKw.length})</button>
        <button class="eezy-m-tab ${activeModalTab === 'ads' ? 'active' : ''}" data-mtab="ads">Ads Analysis (${adsPlan.topKeywords.length})</button>
        <button class="eezy-m-tab ${activeModalTab === 'profit' ? 'active' : ''}" data-mtab="profit">Profit Calc (₹)</button>
        <button class="eezy-m-tab ${activeModalTab === 'reviews' ? 'active' : ''}" data-mtab="reviews">Reviews (${p.reviews.items.length || p.reviews.topics?.length || 0})</button>
      `;
    }

    const TAB_ORDER = ['lqi', 'delivery', 'keywords', 'ads', 'profit', 'reviews'];
    const bodyEl = document.getElementById('eezy-m-body');
    const prevIdx = TAB_ORDER.indexOf(lastModalTab);
    const nextIdx = TAB_ORDER.indexOf(activeModalTab);
    const tabChanged = lastModalTab !== '' && lastModalTab !== activeModalTab;
    const slideCls = nextIdx >= prevIdx ? 'eezy-slide-next' : 'eezy-slide-prev';
    lastModalTab = activeModalTab;
    if (bodyEl) {
      bodyEl.innerHTML = `
          ${activeModalTab === 'lqi' ? `
            <div class="eezy-lqi-layout">
              <div style="display:grid;gap:12px;">
                <div class="eezy-lqi-hero is-${lqi.tier.cls}">
                  <div class="eezy-ring" style="background:conic-gradient(${lqi.tier.color} ${lqi.score * 36}deg, #e2e8f0 0deg);">
                    <div class="eezy-ring-inner">${lqi.score}</div>
                  </div>
                  <div>
                    <div style="display:flex;align-items:center;gap:8px;">
                      <strong style="font-size:16px;">LQI Score Breakdown</strong>
                      <span class="eezy-lqi-pill ${lqi.tier.cls}">${lqi.tier.label}</span>
                    </div>
                    <div style="font-size:12px;color:#475569;margin-top:3px;">
                      Live listing health calculated from real Amazon.in content, images, video, A+ &amp; reviews.
                    </div>
                  </div>
                </div>
                <div class="eezy-lqi-list">
                  ${lqi.checks.map(c => `
                    <div class="eezy-lqi-row">
                      <strong class="eezy-lqi-lbl">${c.label}</strong>
                      <span class="eezy-lqi-det">${esc(c.detail)}</span>
                      <span class="eezy-lqi-pill ${c.status === 'Great' ? 'high' : c.status === 'Average' ? 'med' : 'low'}">${c.status}</span>
                    </div>
                  `).join('')}
                </div>
              </div>

              <div style="display:grid;gap:12px;align-content:start;">
                <div class="eezy-snap-card">
                  <div class="eezy-snap-head">
                    ${p.imageUrl ? `<img class="eezy-snap-thumb" src="${esc(p.imageUrl)}" alt="" />` : ''}
                    <div style="min-width:0;">
                      <strong style="display:block;font-size:12.5px;color:#0b1c2c;line-height:1.35;">${esc(p.title || p.brandName)}</strong>
                      <span style="font-size:11px;color:#64748b;">Live Snapshot · ${p.asin}</span>
                    </div>
                  </div>
                  <div class="eezy-snap-table">
                    <div class="eezy-kv-row"><span>Brand</span><strong>${esc(p.brandName)}</strong></div>
                    <div class="eezy-kv-row"><span>Stock / Buy Box</span><strong style="color:${p.isOutOfStock ? '#dc2626' : (p.hasBuyBox ? '#047857' : '#d97706')};">${p.isOutOfStock ? 'Out of Stock · No Buy Box' : (p.hasBuyBox ? 'In Stock · Active' : 'No Buy Box')}</strong></div>
                    <div class="eezy-kv-row"><span>Sold By</span><strong>${esc(p.soldBy)}</strong></div>
                    <div class="eezy-kv-row"><span>SP / MRP</span><strong>${p.sellingPrice > 0 ? `SP ₹${p.sellingPrice.toLocaleString('en-IN')}` : '—'}${p.mrp > p.sellingPrice && p.sellingPrice > 0 ? ` · MRP ₹${p.mrp.toLocaleString('en-IN')} (-${p.discountPct}%)` : ''}</strong></div>
                    <div class="eezy-kv-row"><span>Fulfillment</span><strong>${p.fulfillment}</strong></div>
                    <div class="eezy-kv-row"><span>Variations</span><strong>${p.variations || 1}</strong></div>
                    <div class="eezy-kv-row"><span>Images</span><strong>${p.imageCount} uploaded</strong></div>
                    <div class="eezy-kv-row"><span>A+ Images</span><strong>${p.hasAPlus ? `✓ ${p.aPlusImageCount} uploaded` : 'Not uploaded'}</strong></div>
                    <div class="eezy-kv-row"><span>Brand Store</span><strong>${p.hasBrandStore ? `<a href="${esc(p.brandStoreUrl)}" target="_blank" rel="noreferrer" style="color:#1f6fa8;text-decoration:none;">✓ Active ↗</a>` : 'Not linked'}</strong></div>
                    <div class="eezy-kv-row"><span>Brand Story</span><strong>${p.hasBrandStory ? '✓ Uploaded' : 'Not uploaded'}</strong></div>
                    <div class="eezy-kv-row"><span>Bought / Mo</span><strong>${esc(p.boughtText || 'Not listed')}</strong></div>
                    <div class="eezy-kv-row"><span>BSR Rank</span><strong>${p.bsr ? `#${p.bsr.toLocaleString('en-IN')}` : 'Not listed'}</strong></div>
                  </div>
                </div>
                <div class="eezy-fld">
                  <label>Client Brand Tag (before syncing to Hub)</label>
                  <input id="eezy-m-brand" value="${esc(profitState.brandTag || p.brandName)}" />
                </div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;">
                  <button type="button" class="eezy-sbtn" id="eezy-m-copy-report" style="flex:1;justify-content:center;padding:9px;">Copy Client Report</button>
                  <button type="button" class="eezy-sbtn primary" id="eezy-m-track-btn" style="flex:1.4;justify-content:center;padding:9px;">+ Track in Eezylife Hub</button>
                </div>
              </div>
            </div>
          ` : activeModalTab === 'delivery' ? (() => {
            const liveStateCode = pincodeToStateCode(p.pincode);
            const asinScans = pincodeScansMap[p.asin] || {};
            // Merge current active page pincode into the live map automatically
            const mergedScans = { ...asinScans };
            if (liveStateCode && p.pincode) {
              mergedScans[liveStateCode] = {
                pin: p.pincode,
                etaLabel: p.delivery.label,
                days: p.delivery.days,
                deliveryRaw: p.deliveryRaw,
                stockText: p.stockText,
                soldBy: p.soldBy,
                price: p.sellingPrice,
                checkedAt: p.scannedAt,
                isCurrent: true,
              };
            }

            const activeCode = selectedStateCode || liveStateCode || 'UP';
            const activeMeta = INDIA_STATE_META[activeCode] || { name: activeCode, capital: '—', pin: '' };
            const activeScan = mergedScans[activeCode] || null;
            const asinOrders = stateOrdersMap[p.asin] || {};
            const totalLoggedUnits = Object.values(asinOrders).reduce((a, b) => a + (Number(b) || 0), 0);
            const soldStateCount = Object.values(asinOrders).filter(v => Number(v) > 0).length;
            const activeUnits = Number(asinOrders[activeCode]) || 0;
            const scannedCount = Object.keys(mergedScans).length;

            const tierForScan = sc => {
              if (!sc) return 'none';
              if (/unavailable|out of stock|not deliverable/i.test(`${sc.stockText || ''} ${sc.etaLabel || ''}`)) return 'risk';
              if (sc.days === null || sc.days === undefined) return 'mod';
              if (sc.days <= 1) return 'fast';
              if (sc.days <= 7) return 'mod';
              return 'slow';
            };

            const mapData = (typeof window !== 'undefined' && window.__EEZY_INDIA_MAP__) || null;

            return `
              <div class="eezy-deliv-kpis">
                <div class="eezy-dkpi"><small>Live ETA</small><strong style="color:#047857;">${esc(p.delivery.label)}</strong></div>
                <div class="eezy-dkpi"><small>Active Pincode</small><strong>${esc(p.locationLabel)}</strong></div>
                <div class="eezy-dkpi"><small>States Scanned</small><strong style="color:#1f6fa8;">${scannedCount} / 36</strong></div>
                <div class="eezy-dkpi"><small>States Sold (Logged)</small><strong style="color:#0b1c2c;">${soldStateCount} · ${totalLoggedUnits} units</strong></div>
              </div>

              <div class="eezy-map-toolbar">
                <div class="eezy-pin-checker">
                  <input id="eezy-pin-inp" type="text" inputmode="numeric" maxlength="6" value="${esc(pincodeInputVal)}" placeholder="Enter 6-digit Indian pincode…" />
                  <button type="button" class="eezy-sbtn primary" id="eezy-pin-check-btn" ${pincodeBusy ? 'disabled' : ''}>${pincodeBusy ? 'Checking…' : 'Check Live ETA'}</button>
                </div>
                <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
                  <button type="button" class="eezy-sbtn" id="eezy-dl-scan-all" ${pincodeBusy ? 'disabled' : ''}>${autoScanInProgress ? 'Scanning India…' : '↻ Scan All 36 States'}</button>
                  <div class="eezy-view-switch">
                    <button type="button" class="eezy-vbtn${deliveryView === 'map' ? ' active' : ''}" id="eezy-dv-map">Map View</button>
                    <button type="button" class="eezy-vbtn${deliveryView === 'table' ? ' active' : ''}" id="eezy-dv-table">Table View</button>
                  </div>
                  <button type="button" class="eezy-sbtn" id="eezy-dl-delivery">↓ CSV</button>
                </div>
              </div>
              ${pincodeMsg ? `<div style="font-size:12px;font-weight:600;color:${pincodeMsg.startsWith('✓') ? '#047857' : '#b45309'};background:${pincodeMsg.startsWith('✓') ? '#ecfdf5' : '#fffbeb'};border:1px solid ${pincodeMsg.startsWith('✓') ? '#a7f3d0' : '#fde68a'};padding:7px 11px;border-radius:8px;">${esc(pincodeMsg)}</div>` : ''}

              ${deliveryView === 'map' ? `
                <div class="eezy-india-wrap">
                  <div class="eezy-map-legend">
                    <strong>ETA Legend</strong>
                    <span><i style="background:#16a34a;"></i>Fast (Same / 1 day)</span>
                    <span><i style="background:#d97706;"></i>Moderate (2–7 days)</span>
                    <span><i style="background:#ea580c;"></i>Slow (Over 7 days)</span>
                    <span><i style="background:#dc2626;"></i>Not deliverable</span>
                    <span><i style="background:#e2e8f0;border:1px solid #cbd5e1;"></i>Not scanned yet</span>
                    <span><i style="background:#1f6fa8;border-radius:50%;"></i>Blue outline = Sold</span>
                    <div style="font-size:10px;color:#94a3b8;padding-top:6px;border-top:1px solid #e2e8f0;">Map: @svg-maps/india<br/>(CC-BY-4.0)</div>
                  </div>

                  <div class="eezy-india-svg-box">
                    <span class="eezy-compass" aria-hidden="true">N ↑</span>
                    <span class="eezy-sea-lbl sea-w" aria-hidden="true">Arabian Sea</span>
                    <span class="eezy-sea-lbl sea-e" aria-hidden="true">Bay of Bengal</span>
                    ${mapData ? `
                      <svg viewBox="${mapData.viewBox}" class="eezy-india-svg" id="eezy-india-svg" role="img" aria-label="Interactive India Delivery and Sales Map">
                        <defs>
                          <linearGradient id="ezTierFast" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#22c55e"/><stop offset="100%" stop-color="#15803d"/></linearGradient>
                          <linearGradient id="ezTierMod" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fbbf24"/><stop offset="100%" stop-color="#d97706"/></linearGradient>
                          <linearGradient id="ezTierSlow" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fb923c"/><stop offset="100%" stop-color="#ea580c"/></linearGradient>
                          <linearGradient id="ezTierRisk" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#f87171"/><stop offset="100%" stop-color="#dc2626"/></linearGradient>
                        </defs>
                        ${mapData.states.map(st => {
                          const sc = mergedScans[st.code];
                          const tier = tierForScan(sc);
                          const hasSales = Number(asinOrders[st.code]) > 0;
                          const isSel = st.code === activeCode;
                          return `<path d="${st.d}" data-st="${st.code}" data-live="${sc ? '1' : '0'}" class="eezy-st-path tier-${tier}${hasSales ? ' has-sales' : ''}${isSel ? ' is-selected' : ''}"><title>${st.name}${sc ? ` · ${sc.etaLabel} (${sc.pin})` : ' · Click to check'}</title></path>`;
                        }).join('')}
                        <g id="eezy-map-pins"></g>
                      </svg>
                    ` : `<div style="padding:20px;color:#64748b;text-align:center;">Map data loading… refresh Amazon.in.</div>`}
                  </div>

                  <div class="eezy-st-detail">
                    <div class="eezy-st-detail-head">
                      <strong>${esc(activeMeta.name)}</strong>
                      <span class="eezy-lqi-pill ${activeScan ? 'high' : 'med'}">${activeScan ? (activeScan.isCurrent ? 'LIVE' : 'SCANNED') : activeMeta.pin}</span>
                    </div>
                    <div class="eezy-sc-row"><span>Capital</span><strong>${esc(activeMeta.capital)}</strong></div>
                    <div class="eezy-sc-row"><span>Pincode</span><strong>${activeScan ? activeScan.pin : activeMeta.pin}</strong></div>
                    <div class="eezy-sc-row"><span>ETA</span><strong>${activeScan ? esc(activeScan.etaLabel) : 'Not scanned yet'}</strong></div>
                    <div class="eezy-sc-row"><span>Stock</span><strong>${activeScan ? esc(String(activeScan.stockText || '').slice(0, 22)) : '—'}</strong></div>
                    <div class="eezy-sc-row"><span>Price</span><strong>${activeScan && activeScan.price > 0 ? `₹${Math.round(activeScan.price).toLocaleString('en-IN')}` : '—'}</strong></div>
                    <div class="eezy-sc-row"><span>Seller</span><strong>${activeScan ? esc(activeScan.soldBy) : '—'}</strong></div>
                    <div class="eezy-sc-row"><span>Checked</span><strong>${activeScan ? activeScan.checkedAt : '—'}</strong></div>
                    ${!activeScan && activeMeta.pin ? `
                      <button type="button" class="eezy-sbtn" id="eezy-st-quick-check" data-pin="${activeMeta.pin}" style="justify-content:center;margin-top:4px;">Check ${activeMeta.pin} Live</button>
                    ` : ''}

                    <div class="eezy-st-sales-box">
                      <label for="eezy-st-units-inp">Seller Central Units Sold (${activeCode})</label>
                      <div style="display:flex;gap:6px;">
                        <input id="eezy-st-units-inp" type="number" min="0" value="${activeUnits || ''}" placeholder="e.g. 24" />
                        <button type="button" class="eezy-sbtn primary" id="eezy-st-units-save">Save</button>
                      </div>
                      <small>Amazon.in hides state-wise sales publicly. Log real units from Seller Central Business Reports.</small>
                    </div>
                  </div>
                </div>
              ` : `
                <div class="eezy-kw-table-wrap">
                  <table class="eezy-kw-table">
                    <thead>
                      <tr><th>State / UT</th><th>Capital</th><th>Pincode</th><th>Delivery ETA</th><th>Units Sold</th><th>Action</th></tr>
                    </thead>
                    <tbody>
                      ${INDIA_STATES.map(st => {
                        const sc = mergedScans[st.code];
                        const units = Number(asinOrders[st.code]) || 0;
                        return `
                          <tr>
                            <td><strong>${esc(st.name)}</strong></td>
                            <td>${esc(st.capital)}</td>
                            <td>${sc ? sc.pin : st.pin}</td>
                            <td>${sc ? `<strong>${esc(sc.etaLabel)}</strong>` : '<span style="color:#94a3b8;">Not scanned</span>'}</td>
                            <td>${units > 0 ? `<strong style="color:#1f6fa8;">${units} sold</strong>` : '—'}</td>
                            <td><button type="button" class="eezy-sbtn" data-tbl-check="${st.pin}" style="padding:3px 9px;font-size:11px;">${sc ? 'Re-check' : 'Check'}</button></td>
                          </tr>
                        `;
                      }).join('')}
                    </tbody>
                  </table>
                </div>
              `}
            `;
          })() : activeModalTab === 'keywords' ? `
            <div class="eezy-kw-toolbar">
              <input id="eezy-kw-search" type="search" value="${esc(kwSearch)}" placeholder="Filter real listing keywords…" style="padding:7px 11px;border:1px solid #cbd5e1;border-radius:7px;font-size:12.5px;min-width:220px;" />
              <div style="display:flex;gap:7px;flex-wrap:wrap;align-items:center;">
                <span style="font-size:11.5px;font-weight:700;color:${bytes <= 250 ? '#047857' : '#b91c1c'};">${bytes}/250 bytes</span>
                <input id="eezy-kw-add-inp" placeholder="Add keyword…" style="padding:6px 9px;border:1px solid #cbd5e1;border-radius:7px;font-size:12px;width:140px;" />
                <button type="button" class="eezy-sbtn" id="eezy-kw-add-btn">+ Add</button>
                <button type="button" class="eezy-sbtn" id="eezy-kw-copy">Copy 250B Terms</button>
                <button type="button" class="eezy-sbtn primary" id="eezy-kw-export">↓ Export CSV</button>
              </div>
            </div>
            <div class="eezy-kw-table-wrap">
              <table class="eezy-kw-table">
                <thead>
                  <tr>
                    <th style="text-align:left;">Keyword</th>
                    <th style="text-align:center;">N-Gram</th>
                    <th style="text-align:center;">Relevancy</th>
                    <th style="text-align:center;">Count</th>
                    <th style="text-align:center;">Placement</th>
                    <th style="text-align:right;">Weight</th>
                  </tr>
                </thead>
                <tbody>
                  ${filteredKw.map(k => `
                    <tr>
                      <td><strong>${esc(k.term)}</strong></td>
                      <td style="text-align:center;">${k.ngram}-gram</td>
                      <td style="text-align:center;"><span class="eezy-rel-pill ${k.relevancy === 'Medium' ? 'med' : ''}">${k.relevancy}</span></td>
                      <td style="text-align:center;">${k.count}×</td>
                      <td style="text-align:center;white-space:nowrap;">
                        ${k.inT ? '<span class="eezy-avail-pill" data-tip="In Title">T</span>' : ''}
                        ${k.inB ? '<span class="eezy-avail-pill b" data-tip="In Bullets">B</span>' : ''}
                        ${k.inD ? '<span class="eezy-avail-pill d" data-tip="In Description">D</span>' : ''}
                        ${!k.inT && !k.inB && !k.inD ? '<span style="color:#94a3b8;">Custom</span>' : ''}
                      </td>
                      <td style="text-align:right;"><strong>${k.weight}</strong></td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
            <div style="font-size:11px;color:#64748b;">
              Legend: <strong>T</strong> = Title · <strong>B</strong> = Bullet Points · <strong>D</strong> = Description. Real keywords extracted directly from this listing (no fake search volume estimates).
            </div>
          ` : activeModalTab === 'ads' ? (() => {
            const visibleKw = adsPlan.topKeywords.filter(k => {
              if (adsState.matchFilter !== 'all' && k.matchType.toLowerCase() !== adsState.matchFilter) return false;
              if (adsState.kwSearch && !k.term.toLowerCase().includes(adsState.kwSearch)) return false;
              return true;
            });
            const competitors = p.adsContext?.competitors || [];
            return `
              <div class="eezy-ads-banner">
                <div>
                  <strong>Amazon.in Sponsored Ads &amp; Bid Planner</strong> · Competition Detected: <strong>${esc(p.adsContext?.competitionLevel || 'Moderate')}</strong> (${p.adsContext?.sponsoredWidgets || 0} sponsored placements · ${competitors.length} rival ASINs found)
                  <div class="eezy-trust-row">
                    <span class="eezy-trust-pill is-fact">✓ Live Verified: Ad Types (${esc(adsPlan.detectedAdTypes.join('/'))}), Placement &amp; Profit Math Ceiling</span>
                    <span class="eezy-trust-pill is-est">◐ India Benchmark Estimate: CPC Bid &amp; Daily Budget (Amazon hides private Seller Central bids)</span>
                  </div>
                </div>
                <div style="display:flex;gap:7px;flex-wrap:wrap;">
                  <button type="button" class="eezy-sbtn" id="eezy-ads-copy-exact">Copy Exact Keywords</button>
                  <button type="button" class="eezy-sbtn primary" id="eezy-ads-export">↓ Export PPC Plan CSV</button>
                </div>
              </div>

              <div class="eezy-ads-ctrl-bar" style="grid-template-columns:repeat(5, minmax(0, 1fr));">
                <div class="eezy-fld">
                  <label>Category CPC Preset</label>
                  <select id="ea-cat">
                    ${Object.entries(CATEGORY_AD_BENCHMARKS).map(([k, v]) => `<option value="${k}" ${adsState.catPreset === k ? 'selected' : ''}>${esc(v.label)}</option>`).join('')}
                  </select>
                </div>
                <div class="eezy-fld">
                  <label>Target ACoS (%)</label>
                  <input id="ea-acos" type="number" min="4" max="80" step="1" value="${adsState.targetAcos}" />
                </div>
                <div class="eezy-fld">
                  <label>Est. Conversion Rate (CVR %)</label>
                  <input id="ea-cvr" type="number" min="2" max="35" step="0.5" value="${adsState.cvrPct}" />
                </div>
                <div class="eezy-fld">
                  <label>Product Yield / COGS (₹)</label>
                  <input id="ea-cogs" type="number" min="0" value="${profitState.cogs}" />
                </div>
                <div class="eezy-fld">
                  <label>Campaign Strategy</label>
                  <select id="ea-goal">
                    <option value="balanced" ${adsState.goal === 'balanced' ? 'selected' : ''}>Balanced Scale (Recommended)</option>
                    <option value="launch" ${adsState.goal === 'launch' ? 'selected' : ''}>Aggressive Launch (Top Rank)</option>
                    <option value="profit" ${adsState.goal === 'profit' ? 'selected' : ''}>Profit Defense (Low ACoS)</option>
                  </select>
                </div>
              </div>

              <div class="eezy-spy-section">
                <div class="eezy-spy-top">
                  <div>
                    <strong style="font-size:13px;color:#2E1A2E;">🔍 Live Competitor Ad Detector (Which Keywords ${esc(p.asin)} Runs Ads On)</strong>
                    <div style="font-size:11px;color:#563054;">${esc(reverseScanMsg || 'Checks live Amazon.in Page-1 search results to detect where this competitor is actually running Sponsored Ads vs Organic rank.')}</div>
                  </div>
                  <div class="eezy-spy-ctrl">
                    <input id="ea-spy-inp" type="text" placeholder="Test any keyword (e.g. room heater)…" />
                    <button type="button" class="eezy-sbtn" id="ea-spy-check-btn" ${reverseScanBusy ? 'disabled' : ''}>+ Check Live</button>
                    <button type="button" class="eezy-sbtn primary" id="ea-spy-rescan-btn" ${reverseScanBusy ? 'disabled' : ''}>${reverseScanBusy ? 'Scanning…' : '↻ Scan Top 5 Keywords'}</button>
                  </div>
                </div>
                ${(reverseAdScansMap[p.asin] || []).length > 0 ? `
                  <div class="eezy-kw-table-wrap" style="margin-top:8px;">
                    <table class="eezy-kw-table">
                      <thead>
                        <tr>
                          <th>Keyword Tested Live</th>
                          <th style="text-align:center;">Competitor Ad Status</th>
                          <th style="text-align:center;">Organic Rank</th>
                          <th style="text-align:center;">Page-1 Ads Density</th>
                          <th>Your Counter-Ad Action &amp; Bid</th>
                        </tr>
                      </thead>
                      <tbody>
                        ${(reverseAdScansMap[p.asin] || []).map(r => `
                          <tr>
                            <td><strong>${esc(r.keyword)}</strong> <span style="font-size:10px;color:#64748b;">(${esc(r.checkedAt)})</span></td>
                            <td style="text-align:center;">
                              ${r.isSponsored
                                ? `<span class="eezy-spy-badge is-ad">● Sponsored #${r.sponsoredPos}</span>`
                                : '<span class="eezy-spy-badge is-none">No Ad Seen</span>'}
                            </td>
                            <td style="text-align:center;">
                              ${r.organicPos ? `<span class="eezy-spy-badge is-org">#${r.organicPos} Organic</span>` : '<span style="font-size:11px;color:#94a3b8;">Not in P1</span>'}
                            </td>
                            <td style="text-align:center;">
                              <strong>${r.totalSpAds} SP</strong> · ${esc((r.adFormats || ['SP']).join('/'))}
                            </td>
                            <td style="font-size:11.5px;color:#2E1A2E;font-weight:600;">${esc(r.counterAction)}</td>
                          </tr>
                        `).join('')}
                      </tbody>
                    </table>
                  </div>
                ` : `
                  <div style="font-size:11.5px;color:#563054;margin-top:6px;">${reverseScanBusy ? 'Scanning live Amazon.in search pages…' : 'Click "Scan Top 5 Keywords" above to check live Sponsored & Organic slots for this ASIN.'}</div>
                `}
              </div>

              <div class="eezy-deliv-kpis">
                <div class="eezy-dkpi"><small>Recommended Daily Budget</small><strong id="ea-tot-budget">₹${adsPlan.totalDailyBudget.toLocaleString('en-IN')}/day</strong></div>
                <div class="eezy-dkpi"><small>Suggested Target Bid</small><strong id="ea-base-bid">₹${adsPlan.baseBid} / click</strong></div>
                <div class="eezy-dkpi"><small>Max Break-Even CPC</small><strong id="ea-max-cpc" style="color:#047857;">₹${adsPlan.maxBreakEvenCpc} / click</strong></div>
                <div class="eezy-dkpi"><small>Break-Even ACoS Ceiling</small><strong id="ea-be-acos">${adsPlan.breakEvenAcos}%</strong></div>
              </div>

              <div class="eezy-adtype-section">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
                  <strong style="font-size:13px;color:#2E1A2E;">Amazon.in Ad Types Strategy (SP · SB · SBV · SD)</strong>
                  <div style="display:flex;gap:5px;flex-wrap:wrap;">
                    ${adsPlan.detectedAdTypes.map(t => `<span class="eezy-adtype-pill is-live">${t} Detected</span>`).join('')}
                  </div>
                </div>
                <div class="eezy-adtype-grid">
                  ${adsPlan.adFormats.map(af => `
                    <div class="eezy-adtype-card${af.detected ? ' is-detected' : ''}">
                      <div class="eezy-ads-camp-top">
                        <strong style="font-size:12px;color:#2E1A2E;">${esc(af.name)}</strong>
                        <span class="eezy-adtype-pill${af.detected ? ' is-live' : ''}">${esc(af.status)}</span>
                      </div>
                      <div style="display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin-top:2px;">
                        <span style="font-size:17px;font-weight:800;color:#563054;">₹${af.budget.toLocaleString('en-IN')}<small style="font-size:10.5px;color:#7D4A78;">/day (${af.sharePct}%)</small></span>
                        <span style="font-size:11px;font-weight:700;color:#047857;">Bid ${esc(af.bidRange)}</span>
                      </div>
                      <div style="font-size:10.5px;font-weight:700;color:#563054;">Placement: ${esc(af.placement)}</div>
                      <div style="font-size:11px;color:#475569;line-height:1.35;">${esc(af.note)}</div>
                    </div>
                  `).join('')}
                </div>
              </div>

              <div class="eezy-ads-camp-grid" id="ea-camp-grid">
                ${adsPlan.campaigns.map(c => `
                  <div class="eezy-ads-camp-card">
                    <div class="eezy-ads-camp-top">
                      <strong style="font-size:12.5px;color:#2E1A2E;">${esc(c.name)}</strong>
                      <span class="eezy-ads-camp-share">${esc(c.share)}</span>
                    </div>
                    <div style="font-size:19px;font-weight:800;color:#563054;">₹${c.budget.toLocaleString('en-IN')}<span style="font-size:11.5px;font-weight:600;color:#7D4A78;"> / day</span></div>
                    <div style="font-size:11px;font-weight:700;color:#047857;">${esc(c.bidding)}</div>
                    <div style="font-size:11.5px;color:#475569;line-height:1.4;">${esc(c.desc)} (${c.targetCount} targets)</div>
                  </div>
                `).join('')}
              </div>

              <div class="eezy-kw-toolbar">
                <div style="display:flex;gap:8px;align-items:center;flex:1;flex-wrap:wrap;">
                  <input id="ea-kw-search" type="search" placeholder="Filter targeting keywords…" value="${esc(adsState.kwSearch)}" style="flex:1;min-width:170px;padding:7px 11px;border:1px solid #D2A7C8;border-radius:8px;font-size:12.5px;" />
                  ${['all', 'exact', 'phrase', 'broad'].map(m => `
                    <button type="button" class="eezy-sbtn ${adsState.matchFilter === m ? 'primary' : ''}" data-ea-match="${m}">${m === 'all' ? 'All Match' : m.charAt(0).toUpperCase() + m.slice(1)}</button>
                  `).join('')}
                </div>
              </div>

              <div class="eezy-kw-table-wrap">
                <table class="eezy-kw-table">
                  <thead>
                    <tr>
                      <th>Target Keyword</th>
                      <th style="text-align:center;">Match Type</th>
                      <th style="text-align:right;">Bid Range (₹)</th>
                      <th style="text-align:right;">Suggested Bid</th>
                      <th style="text-align:right;">Daily Budget</th>
                      <th style="text-align:center;">Est. Clicks/Day</th>
                      <th style="text-align:center;">Priority</th>
                    </tr>
                  </thead>
                  <tbody id="ea-kw-tbody">
                    ${visibleKw.map(k => `
                      <tr>
                        <td>
                          <strong>${esc(k.term)}</strong>
                          <div style="font-size:10.5px;color:#7D4A78;">${k.inT ? 'Title' : k.inB ? 'Bullets' : 'Description'} · ${k.ngram}-gram</div>
                        </td>
                        <td style="text-align:center;"><span class="eezy-match-pill ${k.matchType.toLowerCase()}">${k.matchType}</span></td>
                        <td style="text-align:right;color:#563054;">₹${k.minBid} – ₹${k.maxBid}</td>
                        <td style="text-align:right;"><strong style="color:#2E1A2E;">₹${k.suggestedBid}</strong></td>
                        <td style="text-align:right;"><strong>₹${k.kwDailyBudget}/day</strong></td>
                        <td style="text-align:center;">~${k.estClicks}</td>
                        <td style="text-align:center;"><span class="eezy-lqi-pill ${k.priority === 'Core Winner' ? 'high' : k.priority === 'Scale' ? 'med' : 'low'}">${k.priority}</span></td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
              </div>

              <div class="eezy-ads-subgrid">
                <div class="eezy-ads-box">
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                    <strong style="font-size:13px;color:#2E1A2E;">Live Competitor ASIN Targeting (PAT · ${competitors.length})</strong>
                    <button type="button" class="eezy-sbtn" id="eezy-ads-copy-pat" ${competitors.length === 0 ? 'disabled' : ''}>Copy ASINs</button>
                  </div>
                  <div style="font-size:11.5px;color:#563054;">Target these competitor ASINs detected on this page at <strong>₹${adsPlan.patBid}/click</strong>:</div>
                  ${competitors.length === 0 ? `
                    <div style="font-size:11.5px;color:#64748b;padding:8px 0;">Scroll Amazon page down once to load Sponsored carousel ASINs, then click refresh.</div>
                  ` : `
                    <div class="eezy-ads-pat-list">
                      ${competitors.map(c => `
                        <div class="eezy-ads-pat-row">
                          <div style="min-width:0;">
                            <a href="https://www.amazon.in/dp/${c.asin}" target="_blank" rel="noreferrer" style="font-weight:800;color:#563054;text-decoration:none;">${c.asin} ↗</a>
                            <span style="font-size:10.5px;color:#64748b;margin-left:5px;">${c.sponsored ? 'Sponsored' : 'Related'}</span>
                            <div style="font-size:11px;color:#475569;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:300px;">${esc(c.title)}</div>
                          </div>
                          <div style="text-align:right;white-space:nowrap;">
                            <strong>${c.price ? `₹${c.price.toLocaleString('en-IN')}` : '—'}</strong>
                            ${c.rating ? `<div style="font-size:10.5px;color:#d97706;">${c.rating}★</div>` : ''}
                          </div>
                        </div>
                      `).join('')}
                    </div>
                  `}
                </div>

                <div class="eezy-ads-box">
                  <strong style="font-size:13px;color:#2E1A2E;">Ad-Readiness Guardrails &amp; Negative Keywords</strong>
                  <div style="display:grid;gap:6px;">
                    ${adsPlan.warnings.map(w => `
                      <div style="font-size:11.5px;padding:7px 9px;border-radius:8px;background:#FAF5FB;border:1px solid #D2A7C8;color:#2E1A2E;line-height:1.4;">• ${esc(w)}</div>
                    `).join('')}
                  </div>
                  <div style="font-size:11px;font-weight:700;color:#563054;margin-top:4px;">Starter Negative Phrase List (prevent wasted clicks):</div>
                  <div class="eezy-neg-wrap">
                    ${adsPlan.negativeStarters.map(n => `<span class="eezy-neg-chip">-${esc(n)}</span>`).join('')}
                  </div>
                </div>
              </div>
            `;
          })() : activeModalTab === 'profit' ? `
            <div class="eezy-prof-grid">
              <div style="display:grid;gap:10px;">
                <div class="eezy-form-row">
                  <div class="eezy-fld"><label>Selling Price (₹)</label><input id="ep-price" type="number" value="${Math.round(p.sellingPrice)}" /></div>
                  <div class="eezy-fld"><label>Product Yield / COGS (₹)</label><input id="ep-cogs" type="number" value="${profitState.cogs}" /></div>
                </div>
                <div class="eezy-form-row">
                  <div class="eezy-fld"><label>Referral % (&gt; ₹1,000)</label><input id="ep-ref" type="number" step="0.5" value="${profitState.refPct}" /></div>
                  <div class="eezy-fld"><label>Shipping Fee (₹)</label><input id="ep-ship" type="number" value="${profitState.ship}" /></div>
                </div>
                <div class="eezy-form-row">
                  <div class="eezy-fld"><label>Closing Fee (₹)</label><input id="ep-misc" type="number" value="${profitState.misc}" /></div>
                  <div class="eezy-fld"><label>Advertisement (%)</label><input id="ep-ad" type="number" step="0.5" value="${profitState.adPct}" /></div>
                </div>
                <div class="eezy-form-row">
                  <div class="eezy-fld"><label>Product GST % (0 = Yield Mode)</label><input id="ep-gst" type="number" value="${profitState.gstPct}" /></div>
                  <div class="eezy-fld" style="display:flex;align-items:flex-end;padding-bottom:6px;">
                    <label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;text-transform:none;letter-spacing:0;font-size:11.5px;">
                      <input id="ep-zref" type="checkbox" ${profitState.zeroRefUnder1k ? 'checked' : ''} style="width:14px;height:14px;" />
                      0% Ref ≤ ₹1,000
                    </label>
                  </div>
                </div>
              </div>
              <div style="border:1px solid #dbe4ee;border-radius:12px;padding:16px;background:#f8fafc;display:grid;gap:10px;align-content:start;">
                <div style="display:flex;justify-content:space-between;align-items:baseline;">
                  <span style="font-size:11px;font-weight:700;text-transform:uppercase;color:#64748b;">Net Profit vs Yield</span>
                  <strong id="ep-net" style="font-size:28px;color:${prof.net >= 0 ? '#047857' : '#b91c1c'};">₹${prof.net}</strong>
                </div>
                <div class="eezy-deliv-kpis" style="grid-template-columns:repeat(3,1fr);">
                  <div class="eezy-dkpi"><small>Margin</small><strong id="ep-margin">${prof.margin}%</strong></div>
                  <div class="eezy-dkpi"><small>Net Settle</small><strong id="ep-nsettle">₹${prof.netSettlement}</strong></div>
                  <div class="eezy-dkpi"><small>Break-even ACoS</small><strong id="ep-acos">${prof.acos}%</strong></div>
                </div>
                <div style="font-size:12px;color:#475569;display:grid;gap:4px;">
                  <div class="eezy-sc-row"><span>Referral (${prof.effRef}%)</span><strong id="ep-ref-amt">₹${prof.refFee}</strong></div>
                  <div class="eezy-sc-row"><span>Closing + Shipping</span><strong id="ep-ship-amt">₹${profitState.ship + profitState.misc}</strong></div>
                  <div class="eezy-sc-row"><span>18% GST on Amazon Fees</span><strong id="ep-feegst-amt">₹${prof.feeGst}</strong></div>
                  <div class="eezy-sc-row" style="border-top:1px dashed #cbd5e1;padding-top:4px;"><span>Bank Settlement (inc GST)</span><strong id="ep-settle-amt">₹${prof.settlement}</strong></div>
                  <div class="eezy-sc-row"><span>Advertisement (${profitState.adPct}%)</span><strong id="ep-ad-amt">₹${prof.adFee}</strong></div>
                  <div class="eezy-sc-row"><span>Product GST Component</span><strong id="ep-gst-amt">₹${prof.gstAmt}</strong></div>
                </div>
              </div>
            </div>
          ` : (() => {
            const topics = p.reviews.topics || [];
            const activeTopic = topics.find(t => t.label === selectedTopicLabel) || topics[0] || null;
            const posTopics = topics.filter(t => t.sentiment === 'pos').length;
            const negTopics = topics.filter(t => t.sentiment === 'neg').length;
            const mixTopics = topics.filter(t => t.sentiment === 'mix').length;
            const getTopicAdvice = t => {
              if (!t) return '';
              if (t.sentiment === 'neg') return `Priority fix: Buyers are raising concerns about ${t.label}. Address this directly in bullet #2, product specs, QC/packaging, and A+ FAQ.`;
              if (t.sentiment === 'mix') return `Optimization opportunity: Sentiment on ${t.label} is mixed. Add clear proof/comparison graphics in gallery images & A+ to set accurate buyer expectations.`;
              return `Key strength: Highlight ${t.label} prominently in your main title, bullet #1, and Sponsored Brands headline copy.`;
            };

            return `
              <div class="eezy-deliv-kpis" style="grid-template-columns:repeat(4,1fr);">
                <div class="eezy-dkpi">
                  <small>Overall Rating</small>
                  <div class="eezy-rating-inline" style="margin-top:2px;">
                    <strong>${p.rating || '—'}</strong>
                    ${p.rating ? renderAmazonStars(p.rating, 13) : ''}
                  </div>
                  <div style="font-size:10.5px;color:#64748b;">${p.reviewCount.toLocaleString('en-IN')} ratings</div>
                </div>
                <div class="eezy-dkpi"><small>Positive Signals</small><strong style="color:#047857;">${p.reviews.positive || posTopics}</strong><div style="font-size:10.5px;color:#64748b;">${p.reviews.items.length ? 'reviews (4–5★)' : 'topic highlights'}</div></div>
                <div class="eezy-dkpi"><small>Mixed Topics</small><strong style="color:#d97706;">${mixTopics}</strong><div style="font-size:10.5px;color:#64748b;">to clarify in A+</div></div>
                <div class="eezy-dkpi"><small>Critical Signals</small><strong style="color:#b91c1c;">${p.reviews.critical || negTopics}</strong><div style="font-size:10.5px;color:#64748b;">${p.reviews.items.length ? 'reviews (1–3★)' : 'risk topics'}</div></div>
              </div>

              ${p.reviews.histogram?.length > 0 ? `
                <div class="eezy-hist-box">
                  <div style="font-size:12px;font-weight:700;color:#0f172a;margin-bottom:4px;">Rating Distribution (Live)</div>
                  ${p.reviews.histogram.map(h => `
                    <div class="eezy-hist-row">
                      <span>${h.star}★</span>
                      <div class="eezy-hist-track"><div class="eezy-hist-fill" style="width:${h.pct}%;"></div></div>
                      <strong>${h.pct}%</strong>
                    </div>
                  `).join('')}
                </div>
              ` : ''}

              ${p.reviews.summary ? `
                <div style="border:1px solid #dbe4ee;border-radius:11px;padding:13px 15px;background:#f8fbff;display:grid;gap:10px;">
                  <div>
                    <strong style="color:#0f172a;display:block;margin-bottom:4px;font-size:13px;">Customers Say (Full Summary)</strong>
                    <div style="font-size:12.5px;color:#334155;line-height:1.55;">${esc(p.reviews.summary)}</div>
                  </div>
                  ${topics.length > 0 ? `
                    <div>
                      <div style="font-size:11px;font-weight:700;text-transform:uppercase;color:#64748b;margin-bottom:6px;">Click a topic to view seller action tip</div>
                      <div class="eezy-topic-row" style="margin-top:0;">
                        ${topics.map(t => `
                          <button type="button" class="eezy-topic-pill ${t.sentiment}${activeTopic?.label === t.label ? ' is-active' : ''}" data-topic="${esc(t.label)}">
                            ${esc(t.label)}${t.mentions ? ` (${t.mentions})` : ''}
                          </button>
                        `).join('')}
                      </div>
                    </div>
                    ${activeTopic ? `
                      <div class="eezy-topic-insight ${activeTopic.sentiment}">
                        <strong>${esc(activeTopic.label)} · ${activeTopic.sentiment === 'neg' ? 'Needs Fix' : activeTopic.sentiment === 'pos' ? 'Strength' : 'Mixed Feedback'}</strong>
                        ${activeTopic.quote ? `<div style="font-size:12px;color:#334155;">&ldquo;${esc(activeTopic.quote)}&rdquo;</div>` : ''}
                        <div style="font-size:11.5px;color:#0f172a;"><strong>Seller Action:</strong> ${esc(getTopicAdvice(activeTopic))}</div>
                      </div>
                    ` : ''}
                  ` : ''}
                </div>
              ` : ''}

              <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;">
                <div>
                  <span style="font-size:12.5px;font-weight:700;color:#0f172a;">In-Extension Customer Reviews (${p.reviews.items.length})</span>
                  ${reviewsNote ? `<div style="font-size:11px;color:#64748b;margin-top:2px;">${esc(reviewsNote)}</div>` : ''}
                </div>
                <button type="button" class="eezy-sbtn primary" id="eezy-rev-refresh" ${reviewsLoading ? 'disabled' : ''}>${reviewsLoading ? 'Loading…' : '↻ Refresh Live Reviews'}</button>
              </div>

              ${reviewsLoading ? `
                <div style="padding:16px;text-align:center;color:#2563eb;border:1px dashed #93c5fd;border-radius:10px;background:#eff6ff;font-weight:600;font-size:12.5px;">
                  Refreshing live customer reviews inside this extension…
                </div>
              ` : p.reviews.items.length === 0 ? `
                <div style="padding:14px 16px;color:#475569;border:1px dashed #cbd5e1;border-radius:10px;background:#f8fafc;font-size:12px;line-height:1.5;">
                  Individual review text wasn&apos;t returned on this session yet — all verified <strong>Customers Say</strong> insights, topic sentiments, and rating distribution above are live and ready right here inside the extension.
                </div>
              ` : `
                <div style="display:grid;gap:8px;">
                  ${p.reviews.items.map(r => `
                    <div style="border:1px solid #e2e8f0;border-radius:9px;padding:11px 13px;background:#f8fafc;display:grid;gap:4px;">
                      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                        <div style="font-size:12.5px;font-weight:700;color:#0f172a;">
                          <span style="color:${r.stars >= 4 ? '#059669' : r.stars > 0 && r.stars <= 3 ? '#dc2626' : '#d97706'};">★ ${r.stars || '—'}</span> · ${esc(r.title)}
                        </div>
                        <div style="font-size:11px;color:#64748b;">
                          ${r.verified ? '<span style="color:#b45309;font-weight:700;">Verified</span> · ' : ''}${esc(r.dateText || '')}
                        </div>
                      </div>
                      <div style="font-size:12px;color:#475569;line-height:1.5;">${esc(r.body)}</div>
                    </div>
                  `).join('')}
                </div>
              `}
            `;
          })()}
      `;
    }

    if (tabChanged && bodyEl) {
      bodyEl.classList.remove('eezy-tab-anim', 'eezy-slide-next', 'eezy-slide-prev');
      void bodyEl.offsetWidth;
      bodyEl.classList.add(slideCls);
      bodyEl.scrollTop = 0;
    }

    bg.querySelectorAll('.eezy-m-tab').forEach(btn => {
      btn.onclick = () => {
        if (activeModalTab === btn.dataset.mtab) return;
        activeModalTab = btn.dataset.mtab;
        if (activeModalTab === 'reviews' && currentProduct) {
          const domRev = scrapeReviews();
          if (domRev.items.length > 0 || !fetchedReviewCache.has(currentProduct.asin)) {
            currentProduct.reviews = domRev;
          }
          renderModal();
          if (currentProduct.reviews.items.length === 0 && !reviewsLoading) {
            fetchLiveReviewsForAsin(currentProduct.asin, false);
          }
          return;
        }
        renderModal();
      };
    });

    bg.querySelectorAll('.eezy-topic-pill[data-topic]').forEach(btn => {
      btn.onclick = () => {
        selectedTopicLabel = btn.dataset.topic;
        renderModal();
      };
    });

    const revRefresh = document.getElementById('eezy-rev-refresh');
    if (revRefresh) {
      revRefresh.onclick = () => {
        const domRev = scrapeReviews();
        if (domRev.items.length > 0) {
          currentProduct.reviews = domRev;
          reviewsNote = `Refreshed ${domRev.items.length} reviews from this page.`;
          renderModal();
        } else {
          fetchLiveReviewsForAsin(currentProduct.asin, true);
        }
      };
    }

    const setStatus = (txt, isErr) => {
      const el = document.getElementById('eezy-m-status');
      if (el) {
        el.textContent = txt;
        el.style.color = isErr ? '#b91c1c' : '#047857';
      }
    };

    const brandInp = document.getElementById('eezy-m-brand');
    if (brandInp) brandInp.oninput = () => { profitState.brandTag = brandInp.value; };

    const trackBtn = document.getElementById('eezy-m-track-btn');
    if (trackBtn) trackBtn.onclick = () => saveToEezylifeHub(p, profitState, setStatus);

    const copyRepBtn = document.getElementById('eezy-m-copy-report');
    if (copyRepBtn) {
      copyRepBtn.onclick = () => {
        const missing = lqi.checks.filter(c => c.status !== 'Great').map(c => `${c.label} (${c.detail})`);
        const rep = [
          `Eezylife Amazon.in Audit — ${p.brandName} (${p.asin})`,
          `Title: ${p.title}`,
          `Price: ₹${p.sellingPrice.toLocaleString('en-IN')}${p.mrp > p.sellingPrice ? ` (MRP ₹${p.mrp.toLocaleString('en-IN')}, -${p.discountPct}%)` : ''} | ${p.fulfillment} | Sold By: ${p.soldBy}`,
          `BSR: ${p.bsr ? `#${p.bsr.toLocaleString('en-IN')}` : 'Not listed'} | Rating: ${p.rating}★ (${p.reviewCount}) | Variations: ${p.variations || 1}`,
          `LQI Score: ${lqi.score}/10 (${lqi.tier.label})`,
          `Media: ${p.imageCount} Images | Video: ${p.hasVideo ? 'Yes' : 'No'} | A+: ${p.hasAPlus ? `Yes (${p.aPlusImageCount} imgs)` : 'No'} | Brand Store: ${p.hasBrandStore ? 'Yes' : 'No'} | Brand Story: ${p.hasBrandStory ? 'Yes' : 'No'}`,
          missing.length ? `Needs Improvement: ${missing.join(', ')}` : 'All LQI checks Great!',
          `Top Keywords: ${p.keywords.slice(0, 8).join(', ')}`,
          `Link: https://www.amazon.in/dp/${p.asin}`,
        ].join('\n');
        navigator.clipboard?.writeText(rep);
        setStatus('✓ Copied formatted Client Audit Report to clipboard!', false);
      };
    }

    const dlScanAll = document.getElementById('eezy-dl-scan-all');
    if (dlScanAll) dlScanAll.onclick = () => autoScanAllLocations(p.asin, true);

    const dlDeliv = document.getElementById('eezy-dl-delivery');
    if (dlDeliv) {
      dlDeliv.onclick = () => {
        const liveStateCode = pincodeToStateCode(p.pincode);
        const asinScans = pincodeScansMap[p.asin] || {};
        const mergedScans = { ...asinScans };
        if (liveStateCode && p.pincode) {
          mergedScans[liveStateCode] = {
            pin: p.pincode,
            etaLabel: p.delivery.label,
            soldBy: p.soldBy,
            checkedAt: p.scannedAt,
          };
        }
        const asinOrders = stateOrdersMap[p.asin] || {};
        downloadCsv(`delivery-states-${p.asin}.csv`, ['ASIN', 'Brand', 'State', 'Code', 'Pincode', 'ETA', 'Sold By', 'Units Sold (Logged)', 'Status', 'Checked At'],
          INDIA_STATES.map(st => {
            const sc = mergedScans[st.code];
            return [
              p.asin, p.brandName, st.name, st.code, sc ? sc.pin : st.pin,
              sc ? sc.etaLabel : 'Not scanned', sc ? sc.soldBy : '', asinOrders[st.code] || 0,
              sc ? (st.code === liveStateCode ? 'LIVE' : 'SCANNED') : 'Pending', sc ? sc.checkedAt : '',
            ];
          })
        );
      };
    }

    const dvMap = document.getElementById('eezy-dv-map');
    if (dvMap) dvMap.onclick = () => { deliveryView = 'map'; renderModal(); };
    const dvTable = document.getElementById('eezy-dv-table');
    if (dvTable) dvTable.onclick = () => { deliveryView = 'table'; renderModal(); };

    const pinInp = document.getElementById('eezy-pin-inp');
    if (pinInp) {
      pinInp.oninput = () => { pincodeInputVal = pinInp.value.replace(/\D/g, '').slice(0, 6); if (pinInp.value !== pincodeInputVal) pinInp.value = pincodeInputVal; };
      pinInp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); checkLivePincodeEta(pinInp.value); } };
    }
    const pinBtn = document.getElementById('eezy-pin-check-btn');
    if (pinBtn) pinBtn.onclick = () => checkLivePincodeEta(document.getElementById('eezy-pin-inp')?.value);

    const quickCheck = document.getElementById('eezy-st-quick-check');
    if (quickCheck) quickCheck.onclick = () => checkLivePincodeEta(quickCheck.dataset.pin);

    bg.querySelectorAll('[data-tbl-check]').forEach(btn => {
      btn.onclick = () => checkLivePincodeEta(btn.dataset.tblCheck);
    });

    bg.querySelectorAll('.eezy-st-path[data-st], .eezy-st-tile[data-st]').forEach(tile => {
      tile.onclick = () => {
        selectedStateCode = tile.dataset.st;
        renderModal();
      };
    });

    // Place crisp live radar beacon & state label on scanned / selected states using real SVG path bounding boxes
    const svgEl = document.getElementById('eezy-india-svg');
    const pinsLayer = document.getElementById('eezy-map-pins');
    if (svgEl && pinsLayer) {
      let pinsHtml = '';
      svgEl.querySelectorAll('.eezy-st-path[data-st]').forEach(pathEl => {
        const isLive = pathEl.dataset.live === '1';
        const isSel = pathEl.classList.contains('is-selected');
        if (!isLive && !isSel) return;
        try {
          const b = pathEl.getBBox();
          const cx = Math.round(b.x + b.width / 2);
          const cy = Math.round(b.y + b.height / 2);
          if (isLive) {
            pinsHtml += `<circle cx="${cx}" cy="${cy}" r="14" class="eezy-pin-pulse" />`;
            pinsHtml += `<circle cx="${cx}" cy="${cy}" r="5.5" class="eezy-pin-core" />`;
          } else if (isSel) {
            pinsHtml += `<circle cx="${cx}" cy="${cy}" r="5" class="eezy-pin-sel" />`;
          }
          pinsHtml += `<text x="${cx}" y="${cy - 10}" text-anchor="middle" class="eezy-pin-lbl">${pathEl.dataset.st}</text>`;
        } catch (_) {}
      });
      pinsLayer.innerHTML = pinsHtml;
    }

    const unitsInp = document.getElementById('eezy-st-units-inp');
    if (unitsInp) {
      unitsInp.onkeydown = e => {
        if (e.key === 'Enter') {
          e.preventDefault();
          document.getElementById('eezy-st-units-save')?.click();
        }
      };
    }

    const saveStBtn = document.getElementById('eezy-st-units-save');
    if (saveStBtn) {
      saveStBtn.onclick = () => {
        const val = document.getElementById('eezy-st-units-inp')?.value;
        const code = selectedStateCode || pincodeToStateCode(p.pincode) || 'UP';
        saveStateOrder(p.asin, code, val);
        setStatus(`✓ Saved state sales for ${code}.`, false);
        renderModal();
      };
    }

    const kwSearchEl = document.getElementById('eezy-kw-search');
    if (kwSearchEl) {
      kwSearchEl.oninput = () => {
        kwSearch = kwSearchEl.value.trim().toLowerCase();
        const tbody = bg.querySelector('.eezy-kw-table tbody');
        if (!tbody) return;
        const rows = kwSearch ? allKw.filter(k => k.term.toLowerCase().includes(kwSearch)) : allKw;
        tbody.innerHTML = rows.map(k => `
          <tr>
            <td><strong>${esc(k.term)}</strong></td>
            <td style="text-align:center;">${k.ngram}-gram</td>
            <td style="text-align:center;"><span class="eezy-rel-pill ${k.relevancy === 'Medium' ? 'med' : ''}">${k.relevancy}</span></td>
            <td style="text-align:center;">${k.count}×</td>
            <td style="text-align:center;white-space:nowrap;">
              ${k.inT ? '<span class="eezy-avail-pill" data-tip="In Title">T</span>' : ''}
              ${k.inB ? '<span class="eezy-avail-pill b" data-tip="In Bullets">B</span>' : ''}
              ${k.inD ? '<span class="eezy-avail-pill d" data-tip="In Description">D</span>' : ''}
              ${!k.inT && !k.inB && !k.inD ? '<span style="color:#94a3b8;">Custom</span>' : ''}
            </td>
            <td style="text-align:right;"><strong>${k.weight}</strong></td>
          </tr>
        `).join('');
      };
    }

    const kwAddBtn = document.getElementById('eezy-kw-add-btn');
    if (kwAddBtn) {
      kwAddBtn.onclick = () => {
        const val = document.getElementById('eezy-kw-add-inp')?.value.trim();
        if (val && !customKeywords.includes(val)) customKeywords.unshift(val);
        renderModal();
      };
    }

    const kwCopy = document.getElementById('eezy-kw-copy');
    if (kwCopy) {
      kwCopy.onclick = () => {
        navigator.clipboard?.writeText(searchTerms);
        setStatus(`✓ Copied ${bytes}-byte Seller Central search terms!`, false);
      };
    }

    const kwExport = document.getElementById('eezy-kw-export');
    if (kwExport) {
      kwExport.onclick = () => {
        downloadCsv(`keywords-${p.asin}.csv`, ['Keyword', 'N-Gram', 'Relevancy', 'Occurrences', 'In Title', 'In Bullets', 'In Description', 'Weight'], allKw.map(k => [
          k.term, k.ngram, k.relevancy, k.count, k.inT ? 'Yes' : 'No', k.inB ? 'Yes' : 'No', k.inD ? 'Yes' : 'No', k.weight,
        ]));
      };
    }

    if (activeModalTab === 'ads') {
      const bindAdsNum = (id, setter) => {
        const el = document.getElementById(id);
        if (!el) return;
        el.onchange = () => {
          const v = parseFloat(el.value);
          if (Number.isFinite(v) && v >= 0) setter(v);
          renderModal();
        };
      };
      bindAdsNum('ea-acos', v => { adsState.targetAcos = Math.max(4, Math.min(80, v)); });
      bindAdsNum('ea-cvr', v => { adsState.cvrPct = Math.max(2, Math.min(35, v)); });
      bindAdsNum('ea-cogs', v => { profitState.cogs = v; });

      const goalEl = document.getElementById('ea-goal');
      if (goalEl) goalEl.onchange = () => { adsState.goal = goalEl.value; renderModal(); };

      const catEl = document.getElementById('ea-cat');
      if (catEl) catEl.onchange = () => { adsState.catPreset = catEl.value; renderModal(); };

      const spyCheckBtn = document.getElementById('ea-spy-check-btn');
      const spyInp = document.getElementById('ea-spy-inp');
      if (spyCheckBtn && spyInp) {
        const triggerSpy = () => {
          const val = spyInp.value.trim();
          if (!val) return;
          if (!customKeywords.includes(val.toLowerCase())) customKeywords.unshift(val.toLowerCase());
          spyInp.value = '';
          runCompetitorReverseScan(p, [val], true);
        };
        spyCheckBtn.onclick = triggerSpy;
        spyInp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); triggerSpy(); } };
      }
      const spyRescanBtn = document.getElementById('ea-spy-rescan-btn');
      if (spyRescanBtn) spyRescanBtn.onclick = () => runCompetitorReverseScan(p, [], true);

      const kwSrch = document.getElementById('ea-kw-search');
      if (kwSrch) {
        kwSrch.oninput = () => {
          adsState.kwSearch = kwSrch.value.trim().toLowerCase();
          const tbody = document.getElementById('ea-kw-tbody');
          if (!tbody) return;
          const rows = adsPlan.topKeywords.filter(k => {
            if (adsState.matchFilter !== 'all' && k.matchType.toLowerCase() !== adsState.matchFilter) return false;
            if (adsState.kwSearch && !k.term.toLowerCase().includes(adsState.kwSearch)) return false;
            return true;
          });
          tbody.innerHTML = rows.map(k => `
            <tr>
              <td><strong>${esc(k.term)}</strong><div style="font-size:10.5px;color:#7D4A78;">${k.inT ? 'Title' : k.inB ? 'Bullets' : 'Description'} · ${k.ngram}-gram</div></td>
              <td style="text-align:center;"><span class="eezy-match-pill ${k.matchType.toLowerCase()}">${k.matchType}</span></td>
              <td style="text-align:right;color:#563054;">₹${k.minBid} – ₹${k.maxBid}</td>
              <td style="text-align:right;"><strong style="color:#2E1A2E;">₹${k.suggestedBid}</strong></td>
              <td style="text-align:right;"><strong>₹${k.kwDailyBudget}/day</strong></td>
              <td style="text-align:center;">~${k.estClicks}</td>
              <td style="text-align:center;"><span class="eezy-lqi-pill ${k.priority === 'Core Winner' ? 'high' : k.priority === 'Scale' ? 'med' : 'low'}">${k.priority}</span></td>
            </tr>
          `).join('');
        };
      }

      bg.querySelectorAll('[data-ea-match]').forEach(btn => {
        btn.onclick = () => {
          adsState.matchFilter = btn.dataset.eaMatch;
          renderModal();
        };
      });

      const copyExact = document.getElementById('eezy-ads-copy-exact');
      if (copyExact) {
        copyExact.onclick = () => {
          const exactTerms = adsPlan.topKeywords.filter(k => k.matchType === 'Exact').map(k => k.term);
          navigator.clipboard?.writeText(exactTerms.join('\n'));
          setStatus(`✓ Copied ${exactTerms.length} Exact target keywords!`, false);
        };
      }

      const copyPat = document.getElementById('eezy-ads-copy-pat');
      if (copyPat) {
        copyPat.onclick = () => {
          const asins = (p.adsContext?.competitors || []).map(c => c.asin);
          navigator.clipboard?.writeText(asins.join('\n'));
          setStatus(`✓ Copied ${asins.length} competitor ASINs for PAT campaign!`, false);
        };
      }

      const expAds = document.getElementById('eezy-ads-export');
      if (expAds) {
        expAds.onclick = () => {
          downloadCsv(
            `ppc-ads-plan-${p.asin}.csv`,
            ['Keyword', 'Match Type', 'Min Bid (INR)', 'Suggested Bid (INR)', 'Max Bid (INR)', 'Recommended Daily Budget (INR)', 'Est Daily Clicks', 'Priority'],
            adsPlan.topKeywords.map(k => [k.term, k.matchType, k.minBid, k.suggestedBid, k.maxBid, k.kwDailyBudget, k.estClicks, k.priority])
          );
          setStatus(`✓ Exported ${adsPlan.topKeywords.length} keyword PPC plan CSV!`, false);
        };
      }
    }

    if (activeModalTab === 'profit') {
      // Update ONLY the computed outputs in-place — NEVER call renderModal() while typing!
      const updateProfitOutputs = () => {
        const next = calcProfit({ price: p.sellingPrice, ...profitState });
        const netEl = document.getElementById('ep-net');
        if (netEl) {
          netEl.textContent = `₹${next.net}`;
          netEl.style.color = next.net >= 0 ? '#047857' : '#b91c1c';
        }
        const mEl = document.getElementById('ep-margin');
        if (mEl) mEl.textContent = `${next.margin}%`;
        const nsEl = document.getElementById('ep-nsettle');
        if (nsEl) nsEl.textContent = `₹${next.netSettlement}`;
        const aEl = document.getElementById('ep-acos');
        if (aEl) aEl.textContent = `${next.acos}%`;
        const refEl = document.getElementById('ep-ref-amt');
        if (refEl) refEl.textContent = `₹${next.refFee}`;
        const fgEl = document.getElementById('ep-feegst-amt');
        if (fgEl) fgEl.textContent = `₹${next.feeGst}`;
        const stEl = document.getElementById('ep-settle-amt');
        if (stEl) stEl.textContent = `₹${next.settlement}`;
        const adEl = document.getElementById('ep-ad-amt');
        if (adEl) adEl.textContent = `₹${next.adFee}`;
        const gstEl = document.getElementById('ep-gst-amt');
        if (gstEl) gstEl.textContent = `₹${next.gstAmt}`;
        const shipEl = document.getElementById('ep-ship-amt');
        if (shipEl) shipEl.textContent = `₹${profitState.ship + profitState.misc}`;
      };

      const bindP = (id, key, isPrice = false) => {
        const el = document.getElementById(id);
        if (!el) return;
        el.oninput = () => {
          const val = parseFloat(el.value);
          const safe = Number.isFinite(val) && val >= 0 ? val : 0;
          if (isPrice) p.sellingPrice = safe;
          else profitState[key] = safe;
          updateProfitOutputs();
        };
      };
      bindP('ep-price', '', true);
      bindP('ep-cogs', 'cogs');
      bindP('ep-ref', 'refPct');
      bindP('ep-ship', 'ship');
      bindP('ep-gst', 'gstPct');
      bindP('ep-misc', 'misc');
      bindP('ep-ad', 'adPct');
      const zEl = document.getElementById('ep-zref');
      if (zEl) zEl.onchange = () => { profitState.zeroRefUnder1k = !!zEl.checked; updateProfitOutputs(); };
    }
  }

  function renderAmazonStars(rating, size = 14) {
    const val = Math.max(0, Math.min(5, Number(rating) || 0));
    const starPath = 'M12 2.2l2.92 6.06 6.68.93-4.86 4.68 1.18 6.64L12 17.3l-5.92 3.21 1.18-6.64L2.4 9.19l6.68-.93L12 2.2z';
    let out = '<span class="eezy-stars" aria-hidden="true">';
    for (let i = 1; i <= 5; i++) {
      const fill = Math.max(0, Math.min(1, val - (i - 1)));
      const pct = Math.round(fill * 100);
      const gid = `ezs_${i}_${pct}_${size}`;
      out += `<svg width="${size}" height="${size}" viewBox="0 0 24 24" class="eezy-star-svg">`;
      if (pct > 0 && pct < 100) {
        out += `<defs><linearGradient id="${gid}"><stop offset="${pct}%" stop-color="#ff6200"/><stop offset="${pct}%" stop-color="#ffffff"/></linearGradient></defs>`;
        out += `<path d="${starPath}" fill="url(#${gid})" stroke="#de5200" stroke-width="1.6" stroke-linejoin="round"/>`;
      } else {
        out += `<path d="${starPath}" fill="${pct === 100 ? '#ff6200' : '#ffffff'}" stroke="#de5200" stroke-width="1.6" stroke-linejoin="round"/>`;
      }
      out += '</svg>';
    }
    return out + '</span>';
  }

  function getRatingMeaning(rating, count) {
    const r = Number(rating) || 0;
    if (!r) {
      return { label: 'No Ratings Yet', cls: 'med', meaning: 'This product has no star rating yet. Consider Amazon Vine or early customer follow-up.' };
    }
    if (r >= 4.2) {
      return { label: 'Strong', cls: 'high', meaning: 'Excellent buyer trust and conversion rate. Safe to scale Sponsored Products & ads.' };
    }
    if (r >= 3.9) {
      return { label: 'Good', cls: 'high', meaning: 'Healthy rating for Amazon.in. Keep tracking 1–3★ reviews to push past 4.2★.' };
    }
    if (r >= 3.5) {
      return { label: 'Average', cls: 'med', meaning: `Moderate rating (${r}★ from ${Number(count || 0).toLocaleString('en-IN')} buyers). Check critical reviews for quality, sizing, or packaging issues that can hurt ad conversion.` };
    }
    return { label: 'Needs Attention', cls: 'low', meaning: 'Below 3.5★ strongly hurts click-through rate & conversion. Fix top negative review complaints before increasing ad spend.' };
  }

  function injectProductTopStrip(p, lqi) {
    if (document.getElementById('eezy-top-strip')) return;
    const anchor = document.querySelector('#ppd, #dp-container, #centerCol');
    if (!anchor || !anchor.parentNode) return;

    const strip = document.createElement('div');
    strip.id = 'eezy-top-strip';
    const topKw = p.keywordRows[0]?.term || '—';
    const bsrMain = p.bsrEntries[0];
    const bsrSub = p.bsrEntries[1];
    let detailsOpen = false;
    let activeInfoKey = '';

    let stripOutsideHandler = null;
    if (window.__EEZY_OUTSIDE_HANDLER__) {
      document.removeEventListener('mousedown', window.__EEZY_OUTSIDE_HANDLER__);
    }
    stripOutsideHandler = e => {
      if (activeInfoKey && !strip.querySelector('.eezy-strip-grid')?.contains(e.target)) {
        activeInfoKey = '';
        draw();
      }
    };
    window.__EEZY_OUTSIDE_HANDLER__ = stripOutsideHandler;
    document.addEventListener('mousedown', stripOutsideHandler);

    function renderInfoPopover(key) {
      if (activeInfoKey !== key) return '';
      if (key === 'rating') {
        const info = getRatingMeaning(p.rating, p.reviewCount);
        return `
          <div class="eezy-rating-pop" role="dialog" aria-label="Rating Breakdown">
            <div class="eezy-rpop-top">
              <div class="eezy-rpop-stars">
                <strong>${p.rating || '0.0'}</strong>
                ${renderAmazonStars(p.rating, 16)}
                <span>(${p.reviewCount.toLocaleString('en-IN')})</span>
              </div>
              <button type="button" class="eezy-rpop-x" data-info-close="1" aria-label="Close">×</button>
            </div>
            <div class="eezy-rpop-mean">
              <span class="eezy-lqi-pill ${info.cls}">${info.label}</span>
              <p>${esc(info.meaning)}</p>
            </div>
            ${p.reviews?.histogram?.length > 0 ? `
              <div class="eezy-rpop-hist">
                ${p.reviews.histogram.map(h => `
                  <div class="eezy-hist-row">
                    <span>${h.star}★</span>
                    <div class="eezy-hist-track"><div class="eezy-hist-fill" style="width:${h.pct}%;"></div></div>
                    <strong>${h.pct}%</strong>
                  </div>
                `).join('')}
              </div>
            ` : ''}
            <div class="eezy-rpop-foot">
              <span>Amazon scale: 1.0–5.0 ★</span>
              <button type="button" class="eezy-kpi-link" data-info-tab="reviews" style="border:0;background:none;">See Reviews →</button>
            </div>
          </div>
        `;
      }

      const defs = {
        bsr: {
          title: 'BSR (Best Sellers Rank)',
          badge: bsrMain ? `#${bsrMain.rank.toLocaleString('en-IN')}` : 'Not listed',
          cls: bsrMain && bsrMain.rank <= 5000 ? 'high' : bsrMain ? 'med' : 'low',
          text: 'Measures how fast this product sells compared to others in its Amazon.in category. Lower rank = higher daily sales velocity. Note: "(See Top 100)" is automatically ignored.',
          cta: 'Check Profit Calc →',
          tab: 'profit',
        },
        bought: {
          title: 'Bought in Past Month',
          badge: p.boughtText ? esc(p.boughtText.replace(/bought.*/i, '').trim()) : 'No Badge',
          cls: p.boughtText ? 'high' : 'med',
          text: 'Official demand badge published directly by Amazon.in when recent 30-day order volume passes Amazon’s display threshold (e.g., 50+, 200+, 1K+). Zero estimated/fake sales.',
          cta: 'Track ASIN →',
          tab: 'lqi',
        },
        lqi: {
          title: 'Listing Health (LQI / 10)',
          badge: `${lqi.score} · ${lqi.tier.label}`,
          cls: lqi.tier.cls,
          text: 'Real-time score out of 10 checking Title length, Images (7+), A+ Content, Bullets (5+), Ratings, Reviews, Video, Brand Store, and Brand Story.',
          cta: 'Full Breakdown →',
          tab: 'lqi',
        },
        kw: {
          title: 'Top Weighted Keyword',
          badge: esc(topKw),
          cls: 'high',
          text: 'Highest-weighted real search term appearing across the product Title (5 pts), Bullets (3 pts), and Description (1 pt). Open Keywords to copy 250-byte Seller Central search terms.',
          cta: 'See All Keywords →',
          tab: 'keywords',
        },
        sellers: {
          title: 'Sellers & Buy Box',
          badge: `${p.sellerCount} offer${p.sellerCount === 1 ? '' : 's'}`,
          cls: p.sellerCount <= 2 ? 'high' : 'med',
          text: `Shows competing seller count and the current Buy Box winner (${p.soldBy}). More sellers increase price-war risk & Buy Box rotation.`,
          cta: 'Delivery Map →',
          tab: 'delivery',
        },
      };
      const d = defs[key];
      if (!d) return '';
      return `
        <div class="eezy-rating-pop" role="dialog" aria-label="${esc(d.title)}">
          <div class="eezy-rpop-top">
            <strong style="font-size:12.5px;color:#0f172a;">${esc(d.title)}</strong>
            <button type="button" class="eezy-rpop-x" data-info-close="1" aria-label="Close">×</button>
          </div>
          <div class="eezy-rpop-mean">
            <span class="eezy-lqi-pill ${d.cls}">${d.badge}</span>
            <p>${esc(d.text)}</p>
          </div>
          <div class="eezy-rpop-foot">
            <span>Live Amazon.in metric</span>
            <button type="button" class="eezy-kpi-link" data-info-tab="${d.tab}" style="border:0;background:none;">${d.cta}</button>
          </div>
        </div>
      `;
    }

    function draw() {
      const adsPlanPreview = computeAdsAnalysis(p, lqi, profitState, adsState);
      strip.innerHTML = `
        <div id="eezy-update-inline-slot">${renderUpdateBannerHtml()}</div>
        <div class="eezy-strip-head">
          <div class="eezy-strip-brand">
            <span class="eezy-logo-pill">${logoImg('eezy-logo-img')}</span>
            <button type="button" class="eezy-asin-tag" id="eezy-s-copy-asin" data-tip="Click to copy ASIN">ASIN: ${p.asin}</button>
            ${p.isBestSeller ? `<span class="eezy-bestseller-tag" title="${esc(p.bestSellerBadge || '#1 Best Seller')}">${esc(p.bestSellerBadge || '#1 Best Seller')}</span>` : ''}
            ${p.isOutOfStock
              ? '<span class="eezy-live-tag" style="background:#fef2f2;color:#b91c1c;border-color:#fecaca;">● Out of Stock · No Buy Box</span>'
              : (!p.hasBuyBox
                ? '<span class="eezy-live-tag" style="background:#fffbeb;color:#b45309;border-color:#fde68a;">● No Buy Box</span>'
                : '<span class="eezy-live-tag">● Live</span>')}
            <span style="font-size:10.5px;font-weight:800;color:#6d28d9;background:#F2E9FF;border:1px solid #D1B8FF;padding:2px 7px;border-radius:999px;">v${EXT_VERSION}</span>
          </div>
          <div class="eezy-strip-actions">
            <button type="button" class="eezy-sbtn" id="eezy-s-deliv">🚚 Delivery Timelines</button>
            <button type="button" class="eezy-sbtn" id="eezy-s-kw">⌕ Keywords</button>
            <button type="button" class="eezy-sbtn" id="eezy-s-ads">📊 Ads Analysis</button>
            <button type="button" class="eezy-sbtn" id="eezy-s-prof">₹ Profit Calc</button>
            <button type="button" class="eezy-sbtn primary" id="eezy-s-save">+ Track Product</button>
          </div>
        </div>
        ${(p.imageUrl || p.title) ? `
          <div class="eezy-prod-banner">
            ${p.imageUrl ? `<img class="eezy-prod-thumb" src="${esc(p.imageUrl)}" alt="${esc(p.brandName)}" />` : ''}
            <div class="eezy-prod-info">
              <strong>${esc(p.title || p.brandName)}</strong>
              <span>
                ${esc(p.brandName)} · ${p.fulfillment}${p.isOutOfStock ? ` · <strong style="color:#b91c1c;">Out of Stock (No Buy Box)</strong>` : (!p.hasBuyBox ? ` · <strong style="color:#b45309;">No Buy Box</strong>` : '')}${p.sellingPrice > 0 ? ` · <strong>SP:</strong> ₹${p.sellingPrice.toLocaleString('en-IN')}` : ''}${p.mrp > p.sellingPrice && p.sellingPrice > 0 ? ` · <strong>MRP:</strong> <span>₹${p.mrp.toLocaleString('en-IN')}</span> <span style="color:#047857;font-weight:700;">(-${p.discountPct}%)</span>` : (p.mrp > 0 && p.sellingPrice === 0 ? ` · <strong>MRP:</strong> ₹${p.mrp.toLocaleString('en-IN')}` : '')} · Title: <strong style="color:${p.title.length >= 100 && p.title.length <= 210 ? '#047857' : '#d97706'};">${p.title.length} chars</strong>
              </span>
            </div>
          </div>
        ` : ''}
        <div class="eezy-strip-grid">
          <div class="eezy-kpi-cell eezy-rating-cell">
            <span class="eezy-kpi-lbl">BSR Rank <button type="button" class="eezy-info-btn${activeInfoKey === 'bsr' ? ' active' : ''}" data-info="bsr">i</button></span>
            <strong class="eezy-kpi-val">${bsrMain ? `#${bsrMain.rank.toLocaleString('en-IN')}` : '—'}</strong>
            <span class="eezy-kpi-sub">${bsrSub ? `#${bsrSub.rank} ${esc(bsrSub.category)}` : esc(bsrMain?.category || 'Not listed')}</span>
            ${renderInfoPopover('bsr')}
          </div>
          <div class="eezy-kpi-cell eezy-rating-cell">
            <span class="eezy-kpi-lbl">Bought / Month <button type="button" class="eezy-info-btn${activeInfoKey === 'bought' ? ' active' : ''}" data-info="bought">i</button></span>
            <strong class="eezy-kpi-val">${p.boughtText ? esc(p.boughtText.replace(/bought.*/i, '').trim()) : '—'}</strong>
            <span class="eezy-kpi-sub">${esc(p.boughtText || 'No Amazon badge')}</span>
            ${renderInfoPopover('bought')}
          </div>
          <div class="eezy-kpi-cell eezy-rating-cell" id="eezy-cell-rating">
            <span class="eezy-kpi-lbl">
              Current Rating
              <button type="button" class="eezy-info-btn${activeInfoKey === 'rating' ? ' active' : ''}" data-info="rating" aria-label="Rating breakdown">i</button>
            </span>
            <div class="eezy-rating-inline">
              <strong class="eezy-kpi-val">${p.rating || '—'}</strong>
              ${p.rating ? renderAmazonStars(p.rating, 13) : ''}
            </div>
            <span class="eezy-kpi-sub">(${p.reviewCount.toLocaleString('en-IN')} ratings)</span>
            ${renderInfoPopover('rating')}
          </div>
          <div class="eezy-kpi-cell eezy-rating-cell is-click" id="eezy-cell-lqi">
            <span class="eezy-kpi-lbl">Listing Health <button type="button" class="eezy-info-btn${activeInfoKey === 'lqi' ? ' active' : ''}" data-info="lqi">i</button></span>
            <strong class="eezy-kpi-val">${lqi.score}</strong>
            <span class="eezy-lqi-pill ${lqi.tier.cls}">${lqi.tier.label}</span>
            ${renderInfoPopover('lqi')}
          </div>
          <div class="eezy-kpi-cell eezy-rating-cell is-click" id="eezy-cell-kw">
            <span class="eezy-kpi-lbl">Top Keyword <button type="button" class="eezy-info-btn${activeInfoKey === 'kw' ? ' active' : ''}" data-info="kw">i</button></span>
            <strong class="eezy-kpi-val" style="font-size:15px;">${esc(topKw)}</strong>
            <span class="eezy-kpi-link">See All Keywords</span>
            ${renderInfoPopover('kw')}
          </div>
          <div class="eezy-kpi-cell eezy-rating-cell">
            <span class="eezy-kpi-lbl">Sellers / Sold By <button type="button" class="eezy-info-btn${activeInfoKey === 'sellers' ? ' active' : ''}" data-info="sellers">i</button></span>
            <strong class="eezy-kpi-val">${p.sellerCount}</strong>
            <span class="eezy-kpi-sub">${esc(p.soldBy)}</span>
            ${renderInfoPopover('sellers')}
          </div>
        </div>
        <div class="eezy-strip-foot">
          <span>
            <strong>Sold By:</strong> ${esc(p.soldBy)} · <strong>${p.fulfillment}</strong> · <strong>ETA:</strong> ${esc(p.delivery.label)} (${esc(p.locationLabel)}) · <strong>Ads (${esc((adsPlanPreview.detectedAdTypes || ['SP']).join('/'))}):</strong> Est. Bid <strong>₹${adsPlanPreview.baseBid}</strong> · Budget <strong>₹${adsPlanPreview.totalDailyBudget.toLocaleString('en-IN')}/day</strong> · <strong>Images:</strong> ${p.imageCount} · <strong>Video:</strong> ${p.hasVideo ? '✓' : '✗'} · <strong>A+:</strong> ${p.hasAPlus ? `✓ (${p.aPlusImageCount})` : '✗'}
          </span>
          <button type="button" class="eezy-kpi-link" id="eezy-s-toggle-details" style="border:0;background:none;">${detailsOpen ? 'Hide Details ▲' : 'More Details ▼'}</button>
        </div>
        ${detailsOpen ? `
          <div class="eezy-details-drawer">
            <div><span class="eezy-kpi-lbl">SP / MRP</span><div><strong>${p.sellingPrice > 0 ? `SP ₹${p.sellingPrice.toLocaleString('en-IN')}` : 'Not shown'}</strong>${p.mrp > p.sellingPrice && p.sellingPrice > 0 ? ` · <span style="color:#64748b;">MRP</span> <strong>₹${p.mrp.toLocaleString('en-IN')}</strong> <span style="color:#047857;font-weight:700;">(-${p.discountPct}%)</span>` : (p.mrp > 0 ? ` · MRP ₹${p.mrp.toLocaleString('en-IN')}` : '')}</div></div>
            <div><span class="eezy-kpi-lbl">Brand</span><div><strong>${esc(p.brandName)}</strong></div></div>
            <div><span class="eezy-kpi-lbl">Variations</span><div><strong>${p.variations || 1}</strong></div></div>
            <div><span class="eezy-kpi-lbl">Stock Status</span><div><strong>${esc(p.stockText.slice(0, 42))}</strong></div></div>
          </div>
        ` : ''}
      `;

      strip.querySelector('#eezy-s-copy-asin').onclick = () => {
        navigator.clipboard?.writeText(p.asin);
        const btn = strip.querySelector('#eezy-s-copy-asin');
        btn.textContent = '✓ Copied!';
        setTimeout(() => { btn.textContent = `ASIN: ${p.asin}`; }, 1200);
      };
      strip.querySelectorAll('.eezy-info-btn[data-info]').forEach(btn => {
        btn.onclick = e => {
          e.stopPropagation();
          const k = btn.dataset.info;
          activeInfoKey = activeInfoKey === k ? '' : k;
          draw();
        };
      });
      strip.querySelectorAll('[data-info-close]').forEach(btn => {
        btn.onclick = e => {
          e.stopPropagation();
          activeInfoKey = '';
          draw();
        };
      });
      strip.querySelectorAll('[data-info-tab]').forEach(btn => {
        btn.onclick = e => {
          e.stopPropagation();
          const t = btn.dataset.infoTab;
          activeInfoKey = '';
          draw();
          openModal(t);
        };
      });
      strip.querySelectorAll('.eezy-rating-pop').forEach(pop => {
        pop.onclick = e => e.stopPropagation();
      });
      strip.querySelector('#eezy-s-deliv').onclick = () => openModal('delivery');
      strip.querySelector('#eezy-s-kw').onclick = () => openModal('keywords');
      strip.querySelector('#eezy-s-ads').onclick = () => openModal('ads');
      strip.querySelector('#eezy-s-prof').onclick = () => openModal('profit');
      strip.querySelector('#eezy-cell-lqi').onclick = () => openModal('lqi');
      strip.querySelector('#eezy-cell-kw').onclick = () => openModal('keywords');
      strip.querySelector('#eezy-s-save').onclick = () => openModal('lqi');
      strip.querySelector('#eezy-s-toggle-details').onclick = () => {
        detailsOpen = !detailsOpen;
        draw();
      };
    }

    draw();
    anchor.parentNode.insertBefore(strip, anchor);
  }

  const serpRows = [];

  function renderSerpSummaryBar() {
    const valid = serpRows;
    if (valid.length === 0) return;
    let bar = document.getElementById('eezy-serp-bar');
    const anchor = document.querySelector('span[data-component-type="s-result-info-bar"], .s-desktop-width-max .sg-col-inner, #search .s-main-slot');
    if (!anchor || !anchor.parentNode) return;
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'eezy-serp-bar';
      anchor.parentNode.insertBefore(bar, anchor);
    }

    const priced = valid.filter(r => r.price > 0);
    const avgPrice = priced.length ? Math.round(priced.reduce((s, r) => s + r.price, 0) / priced.length) : 0;
    const mrpPriced = valid.filter(r => r.mrp > 0);
    const avgMrp = mrpPriced.length ? Math.round(mrpPriced.reduce((s, r) => s + r.mrp, 0) / mrpPriced.length) : 0;
    const rated = valid.filter(r => r.ratingNum > 0);
    const avgRating = rated.length ? (rated.reduce((s, r) => s + r.ratingNum, 0) / rated.length).toFixed(1) : '—';
    const primeCount = valid.filter(r => r.isPrime).length;
    const primePct = Math.round((primeCount / valid.length) * 100);
    const sponsoredCount = valid.filter(r => r.isSponsored).length;
    const serpAdTypes = detectSerpAdTypes();
    const avgBid = valid.length ? +(valid.reduce((s, r) => s + (r.ads?.baseBid || 0), 0) / valid.length).toFixed(1) : 0;
    const searchQuery = new URLSearchParams(window.location.search).get('k') || 'Search Results';

    bar.innerHTML = `
      <div class="eezy-strip-head">
        <div class="eezy-strip-brand">
          <span class="eezy-logo-pill">${logoImg('eezy-logo-img')}</span>
          <span class="eezy-asin-tag">Search: <strong>${esc(searchQuery)}</strong></span>
          <span class="eezy-live-tag">● ${valid.length} Scanned</span>
          ${serpAdTypes.map(t => `<span class="eezy-adtype-pill is-live">${t} Ads</span>`).join('')}
        </div>
        <div class="eezy-strip-actions">
          <button type="button" class="eezy-sbtn primary" id="eezy-serp-export">↓ Export ${valid.length} Listings (CSV)</button>
        </div>
      </div>
      <div class="eezy-serp-summary-grid">
        <div class="eezy-kpi-cell"><span class="eezy-kpi-lbl">Listings Found</span><strong class="eezy-kpi-val">${valid.length}</strong><span class="eezy-kpi-sub">${sponsoredCount} Sponsored · Est Avg Bid ₹${avgBid}</span></div>
        <div class="eezy-kpi-cell"><span class="eezy-kpi-lbl">Avg SP</span><strong class="eezy-kpi-val">${avgPrice ? `₹${avgPrice.toLocaleString('en-IN')}` : '—'}</strong><span class="eezy-kpi-sub">${priced.length} priced${avgMrp ? ` · Avg MRP ₹${avgMrp.toLocaleString('en-IN')}` : ''}</span></div>
        <div class="eezy-kpi-cell"><span class="eezy-kpi-lbl">Avg Rating</span><div class="eezy-rating-inline"><strong class="eezy-kpi-val">${avgRating}</strong>${avgRating !== '—' ? renderAmazonStars(Number(avgRating), 13) : ''}</div><span class="eezy-kpi-sub">${rated.length} rated</span></div>
        <div class="eezy-kpi-cell"><span class="eezy-kpi-lbl">Prime / FBA</span><strong class="eezy-kpi-val">${primePct}%</strong><span class="eezy-kpi-sub">${primeCount} of ${valid.length} Prime · ${serpAdTypes.join('/')}</span></div>
      </div>
    `;

    bar.querySelector('#eezy-serp-export').onclick = () => {
      downloadCsv(
        `amazon-search-${searchQuery.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.csv`,
        ['ASIN', 'Title', 'SP (INR)', 'MRP (INR)', 'Discount %', 'Rating', 'Reviews', 'Bought/Month', 'Delivery', 'Prime/FBA', 'Sponsored', 'URL'],
        valid.map(r => [r.asin, r.title, r.price || '', r.mrp || '', r.discountPct || '', r.rating, r.reviewCount || '', r.boughtText, r.delivText, r.isPrime ? 'Yes' : 'No', r.isSponsored ? 'Yes' : 'No', `https://www.amazon.in/dp/${r.asin}`])
      );
    };
  }

  function detectSerpAdTypes() {
    const types = ['SP'];
    if (document.querySelector('[data-component-type="s-ads-metrics"], [data-cel-widget*="TOP_BANNER"], .s-sponsored-header, [data-component-type="sb-desktop-grid"]')) {
      types.push('SB');
    }
    if (document.querySelector('[data-component-type="sbv-video-single-product"], .sbv-video-container, [data-component-type*="sbv"]')) {
      types.push('SBV');
    }
    if (document.querySelector('[data-cel-widget*="ape_Search"], [id*="ape_Search"], [data-cel-widget*="sd_"]')) {
      types.push('SD');
    }
    return types;
  }

  function buildSerpAdsModel({ title, price, ratingNum, reviewCount, isPrime, isSponsored, searchQuery, slotIdx, serpAdTypes }) {
    const sp = price > 0 ? price : 800;
    const estShipping = isPrime ? 65 : 75;
    const estRefPct = sp <= 1000 ? 0 : 12;
    const estCogs = Math.round(sp * 0.35);
    const prof = calcProfit({ price: sp, cogs: estCogs, refPct: estRefPct, ship: estShipping, gstPct: 0, misc: 25, adPct: 0, zeroRefUnder1k: true });
    const breakEvenAcos = Math.max(8, Number(prof.acos) || 22);
    const cvr = ratingNum >= 4.2 && reviewCount >= 100 ? 12 : ratingNum >= 3.8 ? 9 : 7;
    const maxBreakEvenCpc = Math.max(2, +(sp * (breakEvenAcos / 100) * (cvr / 100)).toFixed(2));
    const competitionLevel = serpAdTypes.length >= 3 ? 'High' : 'Moderate';
    const isTopSlot = isSponsored && slotIdx < 4;
    const baseBid = computeMarketCpc({ sp, competitionLevel, isTopSlot, modeMult: 1.0, maxBreakEvenCpc, goal: 'balanced' });
    const totalDailyBudget = isTopSlot ? 250 : (sp >= 2000 ? 200 : 150);
    const placement = isSponsored
      ? (slotIdx < 4 ? 'Top of Search (#1 Row)' : slotIdx < 12 ? 'Mid Search Feed' : 'Rest of Search')
      : 'Organic Rank · Ad Opportunity';

    const cleanQ = String(searchQuery || '').trim().toLowerCase();
    const extracted = extractKeywordRows(title, [], cleanQ);
    const kwList = [];
    const seen = new Set();
    if (cleanQ && cleanQ.length >= 2) {
      seen.add(cleanQ);
      kwList.push({ term: cleanQ, ngram: cleanQ.split(/\s+/).length, inT: true, weight: 15, source: 'Live Search' });
    }
    // Prioritize multi-word buying phrases first (e.g. "sun carbon heater", "carbon room heater")
    const phraseRows = extracted.filter(k => k.ngram >= 2);
    const singleRows = extracted.filter(k => k.ngram === 1);
    for (const k of [...phraseRows, ...singleRows]) {
      if (seen.has(k.term)) continue;
      seen.add(k.term);
      kwList.push({ ...k, source: k.inT ? 'Title Phrase' : 'Category' });
      if (kwList.length >= 12) break;
    }

    const topKeywords = kwList.map((k, idx) => {
      const matchType = k.source === 'Live Search' || (k.ngram >= 2 && k.inT && idx < 4) ? 'Exact' : k.ngram >= 2 ? 'Phrase' : 'Broad';
      const mf = matchType === 'Exact' ? 1.14 : matchType === 'Phrase' ? 0.94 : 0.76;
      const bid = Math.max(2.5, +(baseBid * mf).toFixed(2));
      const minBid = Math.max(1.8, +(bid * 0.76).toFixed(2));
      const maxBid = +(bid * 1.28).toFixed(2);
      const kwDailyBudget = Math.max(60, Math.round((totalDailyBudget * (matchType === 'Exact' ? 0.18 : 0.11)) / 10) * 10);
      return {
        term: k.term,
        source: k.source || 'Title Phrase',
        matchType,
        minBid,
        maxBid,
        suggestedBid: bid,
        kwDailyBudget,
        estClicks: Math.max(3, Math.round(kwDailyBudget / bid)),
        priority: idx < 3 ? 'Core Winner' : idx < 7 ? 'Scale' : 'Test',
      };
    });

    const adFormats = [
      { code: 'SP', name: 'Sponsored Products', status: isSponsored ? 'Running Live' : 'Recommended', detected: isSponsored, sharePct: 55, budget: Math.round(totalDailyBudget * 0.55), suggestedBid: baseBid },
      { code: 'SB', name: 'Sponsored Brands', status: serpAdTypes.includes('SB') ? 'Active on SERP' : 'Optional', detected: serpAdTypes.includes('SB'), sharePct: 20, budget: Math.round(totalDailyBudget * 0.20), suggestedBid: +(baseBid * 1.2).toFixed(2) },
      { code: 'SBV', name: 'SB Video', status: serpAdTypes.includes('SBV') ? 'Active on SERP' : 'High CTR', detected: serpAdTypes.includes('SBV'), sharePct: 15, budget: Math.round(totalDailyBudget * 0.15), suggestedBid: +(baseBid * 1.1).toFixed(2) },
      { code: 'SD', name: 'Sponsored Display', status: serpAdTypes.includes('SD') ? 'Active on SERP' : 'Retargeting', detected: serpAdTypes.includes('SD'), sharePct: 10, budget: Math.max(80, totalDailyBudget - Math.round(totalDailyBudget * 0.90)), suggestedBid: +(baseBid * 0.88).toFixed(2) },
    ];

    return {
      detectedAdTypes: isSponsored ? ['SP', ...serpAdTypes.filter(t => t !== 'SP')] : serpAdTypes,
      placement,
      competitionLevel: serpAdTypes.length >= 3 ? 'High' : 'Moderate',
      searchQuery: cleanQ,
      targetAcos: 18,
      cvrPct: cvr,
      breakEvenAcos,
      maxBreakEvenCpc,
      baseBid,
      totalDailyBudget,
      adFormats,
      topKeywords,
    };
  }

  function injectSearchCards() {
    // Only inject on true top-level Amazon search result cards (never carousels / swatches / duplicates)
    const cards = Array.from(document.querySelectorAll('div[data-component-type="s-search-result"][data-asin]')).filter(c => {
      const asin = (c.getAttribute('data-asin') || '').trim();
      if (!/^[A-Z0-9]{10}$/i.test(asin)) return false;
      if (c.querySelector('.eezy-serp-card')) return false;
      if (c.closest('.a-carousel-card, .s-carousel, [data-component-type="sbv-video-single-product"]')) return false;
      return true;
    });
    const serpAdTypes = detectSerpAdTypes();
    const searchQuery = new URLSearchParams(window.location.search).get('k') || (document.querySelector('#twotabsearchtextbox')?.value || '').trim();

    cards.forEach((card, slotIdx) => {
      const asin = card.getAttribute('data-asin').trim().toUpperCase();
      const cardText = cleanNodeText(card);
      const title = cleanNodeText(card.querySelector('h2 a span, h2 span')) || `Amazon Product ${asin}`;
      const imgEl = card.querySelector('img.s-image');
      const imageUrl = (imgEl?.getAttribute('src') || '').trim();

      const priceZone = card.querySelector('[data-cy="price-recipe"], .s-price-instructions-style') || card;
      const priceZoneText = cleanNodeText(priceZone);

      // Amazon Business & standard SP extraction (skip per-unit rates like ₹138/100 g)
      const isUnitPrice = el => {
        const parentTxt = (el?.parentElement?.textContent || '').trim();
        return /\/\s*(?:100\s*g|kg|g|ml|l|count|unit|pack)\b/i.test(parentTxt);
      };

      let price = 0;
      const inclM = priceZoneText.match(/(?:₹|Rs\.?|\()\s*([\d,]+(?:\.\d{1,2})?)\s*incl\.?\s*GST/i);
      if (inclM) price = Math.round(parseNumber(inclM[1]));
      if (!price) {
        const offEls = Array.from(priceZone.querySelectorAll('.a-price:not(.a-text-price):not([data-a-strike="true"]) .a-offscreen'));
        for (const el of offEls) {
          if (isUnitPrice(el.parentElement)) continue;
          const v = Math.round(parseNumber(el.textContent));
          if (v > 0) { price = v; break; }
        }
      }
      if (!price) {
        const wholeEls = Array.from(priceZone.querySelectorAll('.a-price:not(.a-text-price):not([data-a-strike="true"]) .a-price-whole'));
        for (const el of wholeEls) {
          if (isUnitPrice(el.parentElement)) continue;
          const v = Math.round(parseNumber(el.textContent));
          if (v > 0) { price = v; break; }
        }
      }

      // MRP extraction (strictly > SP; never show SP as MRP)
      let mrp = 0;
      const mrpSelectors = [
        '.a-price.a-text-price .a-offscreen',
        'span.a-price[data-a-strike="true"] .a-offscreen',
        '.basisPrice .a-offscreen',
        '.a-price.a-text-price span[aria-hidden="true"]',
        'span.a-text-price .a-offscreen',
        'span.a-text-price span[aria-hidden="true"]',
        'span[data-a-strike="true"]',
      ];
      for (const sel of mrpSelectors) {
        for (const el of priceZone.querySelectorAll(sel)) {
          if (isUnitPrice(el.parentElement || el)) continue;
          const v = Math.round(parseNumber(el.textContent));
          if (v > price) { mrp = v; break; }
        }
        if (mrp) break;
      }
      if (!mrp) {
        const mrpM = priceZoneText.match(/(?:M\.?\s*R\.?\s*P\.?|List\s*Price)\s*:?\s*(?:₹|Rs\.?|INR)?\s*([\d,]+(?:\.\d{1,2})?)/i);
        if (mrpM) {
          const v = Math.round(parseNumber(mrpM[1]));
          if (v > price) mrp = v;
        }
      }
      if (!mrp && price > 0) {
        const saveM = priceZoneText.match(/Save\s*(?:₹|Rs\.?)\s*([\d,]+)/i);
        if (saveM) {
          const sv = Math.round(parseNumber(saveM[1]));
          if (sv > 0 && sv < price * 10) mrp = price + sv;
        }
      }
      if (!mrp && price > 0) {
        const offPctM = priceZoneText.match(/\(\s*(\d{1,2})\s*%\s*off\s*\)/i);
        const pct = offPctM ? Number(offPctM[1]) : 0;
        if (pct >= 1 && pct <= 90) {
          const est = Math.round(price / (1 - pct / 100));
          if (est > price) mrp = est;
        }
      }
      if (mrp && price && mrp <= price) mrp = 0;
      const discountPct = mrp > price && price > 0 ? Math.round(((mrp - price) / mrp) * 100) : 0;

      const rText = card.querySelector('.a-icon-alt')?.textContent || '';
      const rMatch = rText.match(/([\d.]+)\s+out/i);
      const ratingNum = rMatch ? Number(rMatch[1]) : 0;
      const rating = ratingNum ? String(ratingNum) : '—';
      const revEl = card.querySelector('a[href*="#customerReviews"] span, [data-cy="reviews-block"] span.a-size-base.s-underline-text, span[aria-label*="ratings"]');
      const rawRevTxt = (revEl?.textContent || '').trim();
      let reviewCount = 0;
      if (/([\d.]+)\s*K\b/i.test(rawRevTxt)) {
        reviewCount = Math.round(parseFloat(rawRevTxt.replace(/[^\d.]/g, '')) * 1000);
      } else {
        reviewCount = Math.round(parseNumber(rawRevTxt || '0'));
      }

      const isOutOfStock = /\bCurrently unavailable\b|\bOut of stock\b/i.test(cardText);
      const isPrime = !!(
        card.querySelector('.a-icon-prime, i[aria-label*="Prime"], span[aria-label*="Prime"], svg[aria-label*="Prime"], .s-prime, [data-cy="delivery-recipe"] i.a-icon-prime') ||
        /\bFulfilled by Amazon\b|\bAmazon Prime\b/i.test(cardText)
      );
      const fulfillmentTag = isOutOfStock ? 'Out of Stock' : isPrime ? 'FBA · Prime' : 'Easy Ship';
      const tagClass = isOutOfStock ? 'is-oos' : isPrime ? '' : 'is-fbm';

      const topZoneText = cleanNodeText(card.querySelector('.puis-sponsored-label-text, .s-sponsored-label-info-icon, .a-row.a-spacing-micro'));
      const isSponsored = !!(
        card.classList.contains('AdHolder') ||
        card.querySelector('[data-component-type="sp-sponsored-result"], .puis-sponsored-label-text, .s-sponsored-label-info-icon, a[href*="/sspa/click"], a[aria-label*="Sponsored"], span[aria-label*="Sponsored"]') ||
        /^\s*Sponsored\b|\bSponsored\b/i.test(topZoneText) ||
        /^\s*Sponsored\b/i.test(cardText)
      );
      const topBadgeText = cleanNodeText(card.querySelector('.a-badge-label, .s-badge-text, span.a-badge-text, a[href*="/gp/bestsellers/"]'));
      const bsCardMatch = topBadgeText.match(/(#?\d*\s*Best\s*Seller(?:\s+in\s+[A-Za-z0-9 &,'\-/]{2,40})?)/i);
      const bestSellerBadge = bsCardMatch ? bsCardMatch[1].replace(/^\s*Best\s*Seller/i, '#1 Best Seller').trim() : '';
      const isBestSeller = Boolean(bestSellerBadge);
      const boughtText = (cardText.match(/\b(\d+[K+]?\+?\s*bought in past month)/i) || [])[1] || '';
      const delivMatch = cardText.match(/((?:FREE\s+)?delivery\s+(?:Today|Tomorrow|(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun),?\s+\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)))\b/i);
      const delivText = delivMatch ? delivMatch[1].replace(/^(?:FREE\s+)?delivery\s+/i, '').trim() : '';
      const ads = buildSerpAdsModel({ title, price, ratingNum, reviewCount, isPrime, isSponsored, searchQuery, slotIdx, serpAdTypes });
      const dpAdsHref = `https://www.amazon.in/dp/${asin}#eezy-ads${searchQuery ? `&q=${encodeURIComponent(searchQuery)}` : ''}`;

      if (!serpRows.some(r => r.asin === asin)) {
        serpRows.push({ asin, title, imageUrl, price, mrp, discountPct, ratingNum, rating, reviewCount, boughtText, delivText, isPrime, isSponsored, isOutOfStock, ads });
      }

      const box = document.createElement('div');
      box.className = 'eezy-serp-card';
      box.innerHTML = `
        <div class="eezy-sc-head">
          <div class="eezy-sc-head-top">
            <span class="eezy-logo-pill">${logoImg('eezy-logo-sm')}</span>
            <span class="eezy-fba-tag ${tagClass}">${fulfillmentTag}</span>
          </div>
          <div class="eezy-sc-asin-row">
            <span class="eezy-sc-asin">ASIN: <strong>${asin}</strong> <span class="eezy-sc-copy" data-copy="${asin}">Copy</span></span>
            ${isBestSeller ? `<span class="eezy-bestseller-tag">${esc(bestSellerBadge)}</span>` : ''}
            ${isSponsored ? '<span class="eezy-spon-tag">Sponsored · SP</span>' : ''}
          </div>
        </div>
        <div class="eezy-sc-kpis">
          <div class="eezy-sc-kpi">
            <small>SP</small>
            <strong>${price ? `₹${price.toLocaleString('en-IN')}` : (isOutOfStock ? 'Unavailable' : '—')}</strong>
          </div>
          <div class="eezy-sc-kpi">
            <small>MRP</small>
            <strong>${mrp ? `<span>₹${mrp.toLocaleString('en-IN')}</span>${discountPct ? ` <span class="eezy-disc-tag">-${discountPct}%</span>` : ''}` : '—'}</strong>
          </div>
          <div class="eezy-sc-kpi">
            <small>Rating</small>
            <div class="eezy-rating-inline">${ratingNum ? `<strong>${rating}</strong>${renderAmazonStars(ratingNum, 10)}${reviewCount ? `<span class="eezy-rev-num">(${reviewCount.toLocaleString('en-IN')})</span>` : ''}` : '<strong>—</strong>'}</div>
          </div>
          <div class="eezy-sc-kpi">
            <small>Demand</small>
            <strong>${boughtText ? esc(boughtText.replace(/bought.*/i, '').trim()) : '—'}</strong>
          </div>
          ${delivText ? `<div class="eezy-sc-kpi is-wide"><small>Delivery</small><strong>${esc(delivText)}</strong></div>` : ''}
        </div>
        <div class="eezy-sc-ads-bar${isSponsored ? ' is-sponsored' : ''}">
          <div class="eezy-sc-ads-row">
            <span class="eezy-sc-ads-chip"><strong>Ad Type:</strong> ${isSponsored ? `SP · ${slotIdx < 4 ? 'Top Slot' : 'Search Feed'}` : `Organic (${serpAdTypes.join('/')})`}</span>
            <span class="eezy-sc-ads-chip"><strong>Est. Bid:</strong> ₹${ads.baseBid}/click</span>
            <span class="eezy-sc-ads-chip"><strong>Est. Budget:</strong> ₹${ads.totalDailyBudget.toLocaleString('en-IN')}/day</span>
          </div>
          <button type="button" class="eezy-sc-ads-toggle" aria-expanded="false">
            <span>${isSponsored ? 'Top Keywords &amp; Bids ▾' : 'Ads Analysis ▾'}</span>
          </button>
        </div>
        <div class="eezy-sc-ads-drawer" hidden>
          <div class="eezy-sc-ads-meta">
            <span>✓ Live: <strong>${esc(ads.placement)}</strong></span>
            <span>Math Ceiling CPC: <strong>₹${ads.maxBreakEvenCpc}</strong> · Est. Break-Even ACoS: <strong>${ads.breakEvenAcos}%</strong></span>
          </div>
          <div class="eezy-sc-adtypes-row">
            ${ads.adFormats.map(af => `<span class="eezy-adtype-pill${af.detected ? ' is-live' : ''}">${af.code}: ₹${af.budget}/d (${af.sharePct}%)</span>`).join('')}
          </div>
          <div class="eezy-sc-kw-list">
            <div class="eezy-sc-kw-head">
              <span>Top Targeting Keyword</span>
              <span>Match</span>
              <span>Est. Bid</span>
              <span>Budget/d</span>
            </div>
            ${ads.topKeywords.slice(0, 5).map(k => `
              <div class="eezy-sc-kw-item">
                <span class="eezy-sc-kw-term" title="${esc(k.term)}">${esc(k.term)} <small class="eezy-kw-src">${esc(k.source || 'Title')}</small></span>
                <span class="eezy-match-pill ${k.matchType.toLowerCase()}">${k.matchType}</span>
                <strong>₹${k.suggestedBid}</strong>
                <span>₹${k.kwDailyBudget}</span>
              </div>
            `).join('')}
          </div>
          <div class="eezy-sc-ads-note">
            <span><strong>✓ Live:</strong> Ad Type &amp; Slot · <strong>◐ Model:</strong> India CPC &amp; Budget (private Seller Central bids hidden)</span>
            <a href="${dpAdsHref}" target="_blank" rel="noreferrer">Open Full Ads Tab ↗</a>
          </div>
        </div>
        <div class="eezy-sc-foot">
          <button type="button" class="eezy-sc-save-btn" data-save="${asin}">+ Save</button>
          <a href="${dpAdsHref}" target="_blank" class="eezy-sc-audit-link">Full Audit ↗</a>
        </div>
      `;

      const toggleBtn = box.querySelector('.eezy-sc-ads-toggle');
      const drawer = box.querySelector('.eezy-sc-ads-drawer');
      toggleBtn?.addEventListener('click', e => {
        e.preventDefault();
        e.stopPropagation();
        const isHidden = drawer.hasAttribute('hidden');
        if (isHidden) {
          drawer.removeAttribute('hidden');
          toggleBtn.setAttribute('aria-expanded', 'true');
          toggleBtn.innerHTML = '<span>Hide Ads Analysis ▲</span>';
        } else {
          drawer.setAttribute('hidden', '');
          toggleBtn.setAttribute('aria-expanded', 'false');
          toggleBtn.innerHTML = '<span>Ads Analysis ▾</span>';
        }
      });

      box.querySelector('[data-copy]')?.addEventListener('click', e => {
        e.preventDefault();
        e.stopPropagation();
        navigator.clipboard?.writeText(asin);
        const el = e.currentTarget;
        el.textContent = '✓ Copied';
        setTimeout(() => { el.textContent = 'Copy'; }, 1200);
      });

      box.querySelector('[data-save]')?.addEventListener('click', async e => {
        e.preventDefault();
        e.stopPropagation();
        const btn = e.currentTarget;
        btn.disabled = true;
        btn.textContent = 'Saving…';
        await saveToEezylifeHub({
          asin,
          title,
          imageUrl,
          brandName: title.split(/\s+/)[0] || 'Client Brand',
          fulfillment: isPrime ? 'FBA' : 'Easy Ship',
          stockStatus: isOutOfStock ? 'out_of_stock' : 'in_stock',
          hasBuyBox: !isOutOfStock,
          sellingPrice: price,
          mrp,
          discountPct,
          bsr: isBestSeller ? 1 : 0,
          isBestSeller,
          bestSellerBadge,
          rating: ratingNum,
          reviewCount,
          imageCount: 1,
          hasAPlus: false,
          bullets: [],
          description: '',
          keywords: ads.topKeywords.map(k => k.term),
        }, {
          brandTag: title.split(/\s+/)[0] || 'Client Brand',
          searchQuery,
          adsAnalysis: {
            detectedAdTypes: ads.detectedAdTypes,
            placement: ads.placement,
            competitionLevel: ads.competitionLevel,
            searchQuery: ads.searchQuery,
            targetAcos: ads.targetAcos,
            cvrPct: ads.cvrPct,
            breakEvenAcos: ads.breakEvenAcos,
            maxBreakEvenCpc: ads.maxBreakEvenCpc,
            suggestedBid: ads.baseBid,
            estDailyBudget: ads.totalDailyBudget,
            adFormats: ads.adFormats,
            topKeywords: ads.topKeywords,
          },
        }, (msg, isErr) => {
          btn.textContent = isErr ? 'Sign in first' : '✓ Saved!';
          btn.style.color = isErr ? '#b91c1c' : '#047857';
          if (isErr) setTimeout(() => { btn.disabled = false; btn.textContent = '+ Save'; btn.style.color = ''; }, 2000);
        });
      });

      // Always append at the bottom of the main product card container & ensure height isn't clipped
      const target =
        card.querySelector('.puis-card-container') ||
        card.querySelector('.s-card-container') ||
        card.querySelector('.sg-col-inner') ||
        card;
      if (target && target.style) {
        target.style.height = 'auto';
        target.style.overflow = 'visible';
      }
      target.appendChild(box);
    });

    renderSerpSummaryBar();
  }

  function mountFab() {
    if (document.getElementById('eezy-fab')) return;
    const fab = document.createElement('button');
    fab.id = 'eezy-fab';
    fab.type = 'button';
    fab.innerHTML = `<span class="eezy-logo-pill">${logoImg('eezy-logo-fab')}</span><span>${currentProduct ? `LQI ${currentLqi.score}/10` : 'Seller Suite'}</span>`;
    fab.onclick = () => {
      if (currentProduct) openModal('lqi');
      else injectSearchCards();
    };
    document.body.appendChild(fab);
  }

  let suiteMounted = false;
  let searchObserver = null;

  function showLockFab() {
    if (document.getElementById('eezy-fab')) return;
    const lockFab = document.createElement('button');
    lockFab.id = 'eezy-fab';
    lockFab.type = 'button';
    const hasInlineLogin = typeof window.__EEZY_OPEN_LOGIN__ === 'function';
    lockFab.innerHTML = hasInlineLogin
      ? `<span class="eezy-logo-pill">${logoImg('eezy-logo-fab')}</span><span>Sign in</span>`
      : `<span class="eezy-logo-pill">${logoImg('eezy-logo-fab')}</span><span>Sign in via icon</span>`;
    lockFab.onclick = () => {
      if (typeof window.__EEZY_OPEN_LOGIN__ === 'function') {
        window.__EEZY_OPEN_LOGIN__();
        return;
      }
      lockFab.innerHTML = `<span class="eezy-logo-pill">${logoImg('eezy-logo-fab')}</span><span>Click icon (top-right) to login</span>`;
    };
    document.body.appendChild(lockFab);
  }

  function clearOverlay() {
    suiteMounted = false;
    if (searchObserver) {
      searchObserver.disconnect();
      searchObserver = null;
    }
    if (variationTimer) {
      clearInterval(variationTimer);
      variationTimer = null;
    }
    if (window.__EEZY_OUTSIDE_HANDLER__) {
      document.removeEventListener('mousedown', window.__EEZY_OUTSIDE_HANDLER__);
      window.__EEZY_OUTSIDE_HANDLER__ = null;
    }
    if (window.__EEZY_TWISTER_HANDLER__) {
      document.removeEventListener('click', window.__EEZY_TWISTER_HANDLER__, true);
      window.__EEZY_TWISTER_HANDLER__ = null;
    }
    document.getElementById('eezy-fab')?.remove();
    document.getElementById('eezy-top-strip')?.remove();
    document.getElementById('eezy-serp-bar')?.remove();
    document.getElementById('eezy-modal-backdrop')?.remove();
    document.querySelectorAll('.eezy-serp-card').forEach(el => el.remove());
  }

  let searchDebounce = null;
  let variationTimer = null;
  let lastProductSig = '';

  // Ultra-lightweight signature (<0.05ms — zero DOM cloning!)
  function getLiveSignature() {
    const path = window.location.pathname || '';
    const asinVal = document.querySelector('#ASIN, input[name="ASIN"]')?.value || '';
    const titleVal = (document.querySelector('#productTitle')?.textContent || '').trim().slice(0, 40);
    return `${path}|${asinVal}|${titleVal}`;
  }

  function refreshProductData() {
    if (!suiteMounted) return;
    const fresh = scrapeProduct();
    if (!fresh) return;
    const asinChanged = !currentProduct || fresh.asin !== currentProduct.asin;
    currentProduct = fresh;
    currentLqi = computeLqi(fresh);
    if (asinChanged) {
      sendExtensionPing(fresh.asin, true);
      profitState.cogs = Math.round(fresh.sellingPrice * 0.35) || 250;
      profitState.brandTag = fresh.brandName;
      adsState.cvrPct = currentLqi.score >= 8 ? 12 : currentLqi.score >= 6 ? 9 : 6;
      adsState.catPreset = 'auto';
      adsState.matchFilter = 'all';
      adsState.kwSearch = '';
      reverseScanMsg = '';
      selectedTopicLabel = '';
      reviewsNote = '';
      if (fresh.pincode) selectedStateCode = pincodeToStateCode(fresh.pincode) || selectedStateCode;
    }
    lastProductSig = getLiveSignature();
    document.getElementById('eezy-top-strip')?.remove();
    injectProductTopStrip(currentProduct, currentLqi);
    const fab = document.getElementById('eezy-fab');
    if (fab) fab.innerHTML = `<span class="eezy-logo-pill">${logoImg('eezy-logo-fab')}</span><span>LQI ${currentLqi.score}/10</span>`;
    if (modalOpen && asinChanged) {
      renderModal();
      if (activeModalTab === 'reviews' && currentProduct.reviews.items.length === 0) {
        fetchLiveReviewsForAsin(currentProduct.asin, false);
      }
    }
  }

  function startVariationWatcher() {
    if (variationTimer) clearInterval(variationTimer);
    if (window.__EEZY_TWISTER_HANDLER__) {
      document.removeEventListener('click', window.__EEZY_TWISTER_HANDLER__, true);
    }
    lastProductSig = getLiveSignature();

    // Instant reaction when user clicks a Size / Color / Style swatch (single registered listener)
    const onTwisterClick = e => {
      if (!suiteMounted) return;
      if (e.target.closest('#twister, #twister-plus-inline-twister, #twister_feature_div')) {
        setTimeout(() => refreshProductData(), 850);
      }
    };
    window.__EEZY_TWISTER_HANDLER__ = onTwisterClick;
    document.addEventListener('click', onTwisterClick, true);

    // Zero-lag safety poll (checks pathname + #ASIN + title only — NO cloning)
    variationTimer = setInterval(() => {
      if (!suiteMounted || !currentProduct) return;
      const sig = getLiveSignature();
      if (sig && sig !== lastProductSig) {
        refreshProductData();
      }
    }, 1500);
  }

  function bootSuite() {
    if (suiteMounted) return;
    suiteMounted = true;
    loadStateOrdersOnce();
    startRealtimeHeartbeat();
    document.getElementById('eezy-fab')?.remove();
    currentProduct = scrapeProduct();
    if (currentProduct) {
      currentLqi = computeLqi(currentProduct);
      profitState = {
        cogs: Math.round(currentProduct.sellingPrice * 0.35) || 250,
        refPct: 9,
        ship: 65,
        gstPct: 0,
        misc: currentProduct.sellingPrice <= 300 ? (currentProduct.fulfillment === 'FBA' ? 27 : 2) : (currentProduct.sellingPrice <= 500 ? 23 : (currentProduct.sellingPrice <= 1000 ? (currentProduct.fulfillment === 'FBA' ? 30 : 48) : (currentProduct.fulfillment === 'FBA' ? 55 : 79))),
        adPct: 5,
        zeroRefUnder1k: true,
        brandTag: currentProduct.brandName,
      };
      adsState = {
        targetAcos: 18,
        cvrPct: currentLqi.score >= 8 ? 12 : currentLqi.score >= 6 ? 9 : 6,
        goal: 'balanced',
        catPreset: 'auto',
        matchFilter: 'all',
        kwSearch: '',
      };
      injectProductTopStrip(currentProduct, currentLqi);
      mountFab();
      startVariationWatcher();
      sendExtensionPing(currentProduct.asin, true);

      // If opened from Search Card (#eezy-ads&q=...), inject matched search keyword and open Ads tab
      const hashRaw = window.location.hash || '';
      if (hashRaw.startsWith('#eezy-ads')) {
        const qM = hashRaw.match(/[?&]q=([^&]+)/i);
        if (qM && qM[1]) {
          const decodedQ = decodeURIComponent(qM[1]).trim().toLowerCase();
          if (decodedQ && !customKeywords.includes(decodedQ)) {
            customKeywords = [decodedQ, ...customKeywords];
          }
        }
        setTimeout(() => {
          if (suiteMounted && currentProduct) openModal('ads');
        }, 280);
      }

      // Re-scrape once after 1.6s in case Amazon Business lazy-loaded BSR / Sold By / Price / MRP / A+ / Brand Story
      if (!currentProduct.bsr || !currentProduct.sellingPrice || !currentProduct.mrp || currentProduct.soldBy === 'Not shown' || !currentProduct.hasAPlus || !currentProduct.hasBrandStory) {
        setTimeout(() => {
          if (!suiteMounted) return;
          refreshProductData();
        }, 1600);
      }
      return;
    }

    injectSearchCards();
    mountFab();
    sendExtensionPing('', false);
    searchObserver = new MutationObserver(() => {
      clearTimeout(searchDebounce);
      searchDebounce = setTimeout(() => injectSearchCards(), 260);
    });
    searchObserver.observe(document.body, { childList: true, subtree: true });
  }

  function applyAuthState() {
    chrome.storage.local.get(['eezyEnabled', 'eezyToken'], ({ eezyEnabled, eezyToken }) => {
      if (eezyEnabled === false) {
        clearOverlay();
        return;
      }
      if (!eezyToken) {
        clearOverlay();
        showLockFab();
        return;
      }
      bootSuite();
    });
  }

  chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (msg?.type === 'EEZY_OPEN_TOOL') {
      chrome.storage.local.get(['eezyToken'], ({ eezyToken }) => {
        if (!eezyToken) {
          sendResponse({ ok: false, reason: 'auth_required' });
          return;
        }
        if (!suiteMounted) bootSuite();
        if (!currentProduct) {
          currentProduct = scrapeProduct();
          if (currentProduct) currentLqi = computeLqi(currentProduct);
        }
        if (currentProduct) {
          const map = {
            intelligence: 'lqi',
            lqi: 'lqi',
            keywords: 'keywords',
            ads: 'ads',
            profit: 'profit',
            reviews: 'reviews',
            delivery: 'delivery',
            scanner: 'delivery',
          };
          openModal(map[msg.tool] || 'lqi');
        } else {
          injectSearchCards();
        }
        sendResponse({ ok: true });
      });
      return true;
    }
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && (changes.eezyToken || changes.eezyEnabled)) {
      applyAuthState();
    }
  });

  applyAuthState();
})();

    })(chromeShim, eezyFetch);
  }

  // Silently fetch latest cloud payload in background so all laptops auto-update with zero clicks
  if (typeof GM_xmlhttpRequest === 'function') {
    GM_xmlhttpRequest({
      method: 'GET',
      url: 'https://eezylife-training-hub.vercel.app/eezylife-amazon-payload.json?t=' + Date.now(),
      onload: res => {
        if (!res || res.status < 200 || res.status >= 300) return;
        try {
          const payload = JSON.parse(res.responseText || '{}');
          if (payload && payload.version && payload.code && cmpCloudVer(payload.version, window.__EEZY_VERSION__) > 0) {
            GM_setValue('eezyCloudPayload', payload);
          }
        } catch (_) {}
      },
    });
  }
})();
