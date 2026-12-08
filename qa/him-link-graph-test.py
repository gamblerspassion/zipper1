import importlib.util, json, tempfile, unittest
from pathlib import Path
spec=importlib.util.spec_from_file_location('graph',Path(__file__).resolve().parents[1]/'scripts/audit-him-link-graph.py')
mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod)
class TestGraph(unittest.TestCase):
 def test_discovery_actions_context_and_missing_fragments(self):
  with tempfile.TemporaryDirectory() as tmp:
   root=Path(tmp);dist=root/'dist';dist.mkdir()
   def page(path,body):
    p=dist/path/'index.html';p.parent.mkdir(parents=True,exist_ok=True)
    url='https://homeinternetmatch.com/'+(path+'/' if path else '')
    p.write_text('<link rel="canonical" href="'+url+'">'+body)
   page('', '<header><a href="/a/">A</a></header><main><a href="/a/#ok">A</a><a href="/a/#bad">bad</a><a href="/b/?zip=12345">lookup</a><a href="#get-connected">Order</a><a href="https://homeinternetmatch.com/a/">A</a><a href="/missing/">Missing</a></main>')
   page('a','<main id="ok"><a href="../">Home</a></main>');page('b','<main>B</main>')
   registry=root/'registry.json';registry.write_text(json.dumps([{'path':p,'family':'test','decision':'INDEX'} for p in ['/','/a','/b']]))
   report=mod.audit(dist,registry,root/'report')
   self.assertEqual(report['reachable'],2);self.assertEqual(report['eligibleUnreachable'],1)
   self.assertEqual(report['errors']['missing_fragment'],1);self.assertEqual(report['errors']['missing_target'],1)
   self.assertEqual(report['uniqueDiscoveryEdges'],2);self.assertEqual(report['counts']['action'],1)
   self.assertEqual(report['families']['test']['eligibleNoBodyInbound'],1)
if __name__=='__main__':unittest.main()
