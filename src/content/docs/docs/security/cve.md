---
title: 일반 취약점 및 노출(CVE)
---

다음은 [GitHub의 OpenTelemetry 조직](https://github.com/open-telemetry/)에 속한 모든 리포지터리에서 보고된 일반 취약점 및 노출(CVE) 목록이다. 원시 데이터는 [sig-security](https://github.com/open-telemetry/sig-security) 리포지터리에 저장되며 매일 갱신된다.

<table id="cve-table">
  <thead>
    <tr>
      <th>CVE ID</th>
      <th>문제 요약</th>
      <th>심각도</th>
      <th>리포지터리</th>
    </tr>
  </thead>
  <tbody>
  </tbody>
</table>

<script id="main-script">
  'use strict';
  (function() {
    function fetchAndRender() {
      fetchData()
        .then(renderTable);
    }

    function fetchData() {
      var url = 'https://raw.githubusercontent.com/open-telemetry/sig-security/data-source/published_output.json';
      return fetch(url)
        .then(function(response) {
          return response.json();
        });
    }

    function renderTable(data) {
      var table = document.getElementById('cve-table').querySelector('tbody');

      data.sort((a, b) => b.cve_id.localeCompare(a.cve_id));

      data.forEach(item => {
        var row = table.insertRow();

        const cell1 = row.insertCell(0);
        const link = document.createElement('a');
        link.href = item['html_url'];
        link.target = '_blank';
        link.textContent = item['cve_id'];
        cell1.appendChild(link);

        const cell2 = row.insertCell(1);
        cell2.textContent = item['summary'];
        const cell3 = row.insertCell(2);
        cell3.textContent = item['severity'];

        const cell4 = row.insertCell(3);
        // cell4.textContent = item['repo'];
        const link2 = document.createElement('a');
        link2.href = 'https://www.github.com/open-telemetry/' + item['repo'] + '/security/advisories';
        link2.target = '_blank';
        link2.textContent = item['repo'];
        cell4.appendChild(link2);
      });
    }

    fetchAndRender();
  })();
</script>
