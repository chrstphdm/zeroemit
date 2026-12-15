params {
  x: Integer = 1
  name: String = 'a'
  flag: Boolean = false
  other: Integer = 5
}

workflow {
  println "x=${params.x + 1} name=${params.name} flag=${params.flag} other=${params.other + 1}"
}
