params.x = 1
params.name = 'a'
params.flag = false

workflow {
  println "x=${params.x + 1} name=${params.name} flag=${params.flag} y=${params.y}"
}
